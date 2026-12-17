const { automaticOrderAllocation } = require("./algorithm");
const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const moment = require("moment-timezone");
const cron = require("node-cron");
const OrderModal = require("../../models/order");
const NotificationMessage = require("../../services/push-notification/notification-message");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");

module.exports.orderAllocationChron = async (cronExp) => {
  cron.schedule(
    cronExp,
    async () => {
      try {
        const locationsFound = await LocationModel.find({
          $and: [{ isDeleted: false }],
        });

        locationsFound.forEach(async (element) => {
          await automaticOrderAllocation(element._id);
        });

        console.log(
          "Chron Job of Automatic Order Allocation Ran successfully! Time : ",
          moment().utcOffset("+05:30").format()
        );
        return true;
      } catch (error) {
        console.log("Failed to run orderAllocationChron", error);
      }
    },
    {
      timezone: "Asia/Kolkata",
    }
  );
};

// const cron = require('node-cron');

module.exports.automaticShiftOrdersSlot = async (cronExp) => {
  cron.schedule(
    cronExp,
    async () => {
      try {
        const currentTime = moment().utcOffset("+05:30").format("HH");
        const todayDate = moment().utcOffset("+05:30").format("YYYY-MM-DD");
        const orders = await OrderModal.find({
          status: { $nin: ["DELIVERED", "CANCELLED"] },
        }).populate("locationId", "slots").populate("userId", "firebaseToken");

        for (const order of orders) {
          if (!order.locationId) {
            console.log(`Order ID for location Id null: ${order.orderId}`);
            continue;
          }

          const createdAtDate = moment(order.createdAt).utcOffset("+05:30").format("YYYY-MM-DD");
          const currentTimeMinutes = currentTime * 60;
          const locationSlots = order.locationId.slots;

          if (moment(createdAtDate).isSame(todayDate)) {
            const activeSlot = locationSlots.find(slot => currentTimeMinutes >= parseInt(slot.startTime) * 60 && currentTimeMinutes < parseInt(slot.endTime) * 60);

            if (activeSlot) {
              order.slot = activeSlot.slotName;
              order.timeslotStart = activeSlot.startTime;
              order.timeslotEnd = activeSlot.endTime;
              await order.save();

              console.log(`Shifted Order- ${order.orderId} to ${activeSlot.slotName} (${activeSlot.startTime} - ${activeSlot.endTime})`);

              const userId = order.userId;
              const userOrderSlotShiftNotification = new NotificationMessage(
                "Slot Shifted",
                `Shifted Order- ${order.orderId} to ${activeSlot.slotName} (${activeSlot.startTime} - ${activeSlot.endTime})`
              );

              await NotificationModel.create({
                title: userOrderSlotShiftNotification.title,
                body: userOrderSlotShiftNotification.body,
                notificationType: notificationType.USER,
                identifier: userId._id,
              });

              await sendNotificationToMultiple(
                userId.firebaseToken,
                userOrderSlotShiftNotification
              );
            } else {
              const nextDaySlot = locationSlots.find(slot => slot.isActive && parseInt(slot.startTime) === 0);

              if (nextDaySlot) {
                const date = moment(order.createdAt).format();
                const ISOStartDate = new Date(date);
                const todayStartDateISO = new Date(ISOStartDate.getTime() + 24 * 60 * 60 * 1000);

                order.slot = nextDaySlot.slotName;
                order.timeslotStart = nextDaySlot.startTime;
                order.timeslotEnd = nextDaySlot.endTime;
                order.createdAt = todayStartDateISO;
                await order.save();

                console.log(`Shifted Order- ${order.orderId} to ${nextDaySlot.slotName} (${nextDaySlot.startTime} - ${nextDaySlot.endTime})`);

                const userId = order.userId;
                const userOrderSlotShiftNotification = new NotificationMessage(
                  "Slot Shifted",
                  `Shifted Order- ${order.orderId} to ${nextDaySlot.slotName} (${nextDaySlot.startTime} - ${nextDaySlot.endTime})`
                );

                await NotificationModel.create({
                  title: userOrderSlotShiftNotification.title,
                  body: userOrderSlotShiftNotification.body,
                  notificationType: notificationType.USER,
                  identifier: userId._id,
                });

                await sendNotificationToMultiple(
                  userId.firebaseToken,
                  userOrderSlotShiftNotification
                );
              }
            }
          }
        }

        console.log("Next slot shifting cron ran successfully!");
        return true;
      } catch (error) {
        console.log("Error at automaticShiftOrdersSlot in order/algorithm => Error : ", error);
      }
    },
    {
      timezone: "Asia/Kolkata",
    }
  );
};

