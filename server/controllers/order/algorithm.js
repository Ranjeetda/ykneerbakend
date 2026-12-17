const OrderModal = require("../../models/order");
const DeliveryBoyModal = require("../../models/deliveryBoy");
const NotificationModel = require("../../models/notification");
const LocationModel = require("../../models/location");
const kmeans = require("node-kmeans");
const moment = require("moment-timezone");

const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");

const NotificationMessage = require("../../services/push-notification/notification-message");
const notificationType = require("../../services/in-app-notification/notification-type-enum");

const employeeNewlistAllotted = new NotificationMessage(
  "New list allotted",
  "Hello!! The list of Orders to be delivered is ready"
);

module.exports.automaticOrderAllocation = async (locationId) => {
  try {
    const startTime = moment.tz("Asia/Kolkata").startOf("day").utc().format(); // start of today in IST timezone in ISO Format
    const endTime = moment.tz("Asia/Kolkata").endOf("day").utc().format(); // end of today in IST timezone in ISO Format

    const availableDeliveryBoys = await DeliveryBoyModal.find({
      $and: [
        { locationId: locationId },
        { available: true },
        { isDeleted: false },
      ],
    }).select("_id");

    let deliveryBoyCount = availableDeliveryBoys.length;

    if (deliveryBoyCount >= 1) {
      const locationOrders = await OrderModal.find({
        $and: [
          { locationId: locationId },
          { status: { $ne: "DELIVERED" } },
          { status: { $ne: "ASSIGNED" } },
          { status: { $ne: "CANCELLED" } },
          { createdAt: { $gt: startTime } },
          { createdAt: { $lte: endTime } },
        ],
      });
      if (locationOrders.length > 0) {
        if (locationOrders.length <= deliveryBoyCount) {
          deliveryBoyCount = 1;
        }

        const map = new Map();
        const arr = [];

        for (let i = 0; i < locationOrders.length; i++) {
          let d = [
            locationOrders[i].deliveryAddress.latitude,
            locationOrders[i].deliveryAddress.longitude,
          ];
          arr.push(d);

          map.set(locationOrders[i]._id, d);
        }

        const assignMap = new Map();

        kmeans.clusterize(arr, { k: deliveryBoyCount }, (err, res) => {
          if (err) {
            console.error(err);
          } else {
            for (let i = 0; i < res.length; i++) {
              let deliveryBoyId = availableDeliveryBoys[i]._id;
              for (let j = 0; j < res[i].cluster.length; j++) {
                assignMap.set(res[i].cluster[j], deliveryBoyId);
              }
            }

            // console.log(assignMap)
            // console.log(map)

            map.forEach(async (key, value) => {
              console.log(
                "order : ",
                value,
                " delivery : ",
                assignMap.get(key)
              );
              await OrderModal.findOneAndUpdate(
                { _id: value },
                {
                  $set: {
                    deliveryBoyId: assignMap.get(key),
                    status: "ASSIGNED",
                  },
                }
              );
              const deliveryBoyId = assignMap.get(key);

              const deliveryBoy = availableDeliveryBoys.find(({ _id }) => {
                return _id == deliveryBoyId;
              });

              await NotificationModel.create({
                title: employeeNewlistAllotted.title,
                body: employeeNewlistAllotted.body,
                notificationType: notificationType.EMPLOYEE,
                identifier: deliveryBoyId,
              });

              await sendNotificationToMultiple(
                deliveryBoy.firebaseToken,
                employeeNewlistAllotted
              );
            });
          }
        });
      }
    } else {
      // const location = await LocationModel.findOne({
      //   _id: locationId,
      // }).select('firebaseToken')
      // const supplierNoDeliveryBoyToAssignNotification = new NotificationMessage(
      //   'No delivery partner available',
      //   'Oops! No delivery partner to assign orders',
      // )
      // await NotificationModel.create({
      //   title: supplierNoDeliveryBoyToAssignNotification.title,
      //   body: supplierNoDeliveryBoyToAssignNotification.body,
      //   notificationType: notificationType.LOCATION,
      //   identifier: locationId,
      // })
      // await sendNotificationToMultiple(
      //   location.firebaseToken,
      //   supplierNoDeliveryBoyToAssignNotification,
      // )
    }

    return true;
  } catch (error) {
    console.log(
      "Error at automaticOrderAllocation in order => Error : ",
      error
    );
  }
};

module.exports.automaticShiftOrdersSlot = async (request, response, next) => {
  try {
    // taking minutes 120, 160 etc
    let currentTime = moment().utcOffset("+05:30").format("HH");
    const todayDate = moment().utcOffset("+05:30").format("YYYY-MM-DD");

    currentTime = currentTime * 60;
    const orders = await OrderModal.find({
      status: { $nin: ["DELIVERED", "CANCELLED"] },
    }).populate("locationId", "slots");

    const shiftOrders = async () => {
      return Promise.all(
        orders.map(async (order) => {
          const createdAtDate = moment(order.createdAt)
            .utcOffset("+05:30")
            .format("YYYY-MM-DD");
          // checking if the order date is the same
          if (moment(createdAtDate).isSame(todayDate)) {
            const locationSlots = order.locationId.slots;

            // finding the active slot based on current time
            const activeSlot = locationSlots.find(
              (slot) =>
                currentTime >= parseInt(slot.startTime) * 60 &&
                currentTime < parseInt(slot.endTime) * 60
            );

            if (activeSlot) {
              // shifting the order to the active slot
              order.slot = activeSlot.slotName;
              order.timeslotStart = activeSlot.startTime;
              order.timeslotEnd = activeSlot.endTime;
              await order.save();
            } else {
              // finding the next available slot for the next day
              const nextDaySlot = locationSlots.find(
                (slot) => slot.isActive && parseInt(slot.startTime) === 0
              );

              if (nextDaySlot) {
                const date = moment(order.createdAt).format();
                const ISOStartDate = new Date(date);

                const todayStartDateISO = new Date(
                  ISOStartDate.getTime() + 24 * 60 * 60 * 1000
                );

                // shifting the order to the next day slot
                const foundOrder = await OrderModal.findOneAndUpdate(
                  { _id: order._id },
                  {
                    $set: {
                      slot: nextDaySlot.slotName,
                      timeslotStart: nextDaySlot.startTime,
                      timeslotEnd: nextDaySlot.endTime,
                      createdAt: todayStartDateISO,
                    },
                  }
                );
              }
            }
          }
        })
      );
    };
    await shiftOrders();

    return response.status(200).json({
      success: true,
      message: "All orders shifted",
      data: null,
    });
  } catch (error) {
    console.log(
      "Error at automaticShiftOrdersSlot in order/algorithm => Error : ",
      error
    );
  }
};
