const cron = require("node-cron");
const SupplierModel = require("../../models/supplier");
const UserModel = require("../../models/user");
const CouponModel = require("../../models/coupon");
const NotificationModel = require("../../models/notification");
const { sendNotificationToMultiple } = require("./push-notification");
const notificationType = require("../in-app-notification/notification-type-enum");
const OrderModel = require("../../models/order");
const { token } = require("morgan");
exports.scheduleSupplierSalesNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    let deviceTokens = [];

    const suppliers = await SupplierModel.find({ isDeleted: false }).select(
      "firebaseToken"
    );

    suppliers.forEach(({ firebaseToken }) => {
      firebaseToken.forEach((token) => {
        deviceTokens.push(token);
      });
    });
    await NotificationModel.create({
      title: message.title,
      body: message.body,
      notificationType: notificationType.ALL_LOCATION,
      identifier: null,
    });

    await sendNotificationToMultiple(deviceTokens, message);
  });
};

exports.scheduleUserShareNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    try {
      console.log("Notifying user to share..");

      let deviceTokens = [];

      const users = await UserModel.find({ isDeleted: false }).select(
        "firebaseToken"
      );

      users.forEach(({ firebaseToken }) => {
        firebaseToken.forEach((token) => {
          deviceTokens.push(token);
        });
      });

      await NotificationModel.create({
        title: message.title,
        body: message.body,
        notificationType: notificationType.ALL_USER,
        identifier: null,
      });

      await sendNotificationToMultiple(deviceTokens, message);
    } catch (err) {
      console.log("Failed to send user share notification ", err);
    }
  });
};

exports.scheduleUnAddedUserNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying unadded user..");
    let deviceTokens = [];

    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: null,
    }).select("firebaseToken");

    users.forEach(({ firebaseToken }) => {
      firebaseToken.forEach((token) => {
        deviceTokens.push(token);
      });
    });

    users.forEach(async (user) => {
      await NotificationModel.create({
        title: message.title,
        body: message.body,
        notificationType: notificationType.USER,
        identifier: user._id,
      });
    });

    await sendNotificationToMultiple(deviceTokens, message);
  });
};

exports.scheduleTest = () => {
  cron.schedule(
    "* * * * *",
    async () => {
      console.log("this is a Test", new Date());
    },
    {
      timezone: "Asia/Kolkata",
    }
  );
};

exports.scheduleUnorderedUserNotification24 = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying unordered user..");
    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: { $ne: null },
       createdAt: { $lte: Date.now() - 24 * 60 * 60 * 1000 },
    }).select("firebaseToken");

    const chunkSize = 500;
    let deviceTokens = [];
    for (const user of users) {
      deviceTokens = [];
      const orderExist = await OrderModel.exists({ userId: user._id });
       if (!orderExist) {
        user.firebaseToken.forEach((token) => {
          deviceTokens.push(token);
        });

        const firstCoupon = await CouponModel.create({
          couponCode: "FIRSTDROP",
          description: "Get up to 10% off your first order!",
          couponType: "AMOUNT",
          userId: user._id,
          discountPercent: 10,
          discountAmount: 2,
          minOrderAmount: 27,
          expiryDate: new Date(Date.now() + 96 * 60 * 60 * 1000),
        });

        await NotificationModel.create({
          title: message.title,
          body: message.body,
          notificationType: "USER",
          identifier: user._id,
          link: `couponId:${firstCoupon._id}`,
        });
        await sendNotificationToMultiple(deviceTokens, message, '', `couponId:${firstCoupon._id}`);
       }
    }
    // const numChunks = Math.ceil(deviceTokens.length / chunkSize);
    // const chunks = Array.from({ length: numChunks }, (_, i) =>
    //   deviceTokens.slice(i * chunkSize, (i + 1) * chunkSize)
    // );
    // await Promise.all(
    //   chunks.map(async (tokensChunk) => {
    //     await sendNotificationToMultiple(tokensChunk, message);
    //   })
    // );
  });
};

exports.scheduleUnorderedUserNotification48 = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying unordered user..");
    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: { $ne: null },
      createdAt: { $lte: Date.now() - 72 * 60 * 60 * 1000 },
    }).select("firebaseToken");

    const chunkSize = 500;
    let deviceTokens = [];
    for (const user of users) {
      const orderExist = await OrderModel.exists({ userId: user._id });
      if (!orderExist) {
        user.firebaseToken.forEach((token) => {
          deviceTokens.push(token);
        });

        const secondCoupon = await CouponModel.create({
          couponCode: "WATER15",
          description: "Get up to 15% off your first order!",
          couponType: "AMOUNT",
          userId: user._id,
          discountPercent: 15,
          discountAmount: 4,
          minOrderAmount: 27,
          expiryDate: new Date(Date.now() + 48 * 60 * 60 * 1000),
        });

        await NotificationModel.create({
          title: message.title,
          body: message.body,
          notificationType: "USER",
          identifier: user._id,
        });
      }
    }
    const numChunks = Math.ceil(deviceTokens.length / chunkSize);
    const chunks = Array.from({ length: numChunks }, (_, i) =>
      deviceTokens.slice(i * chunkSize, (i + 1) * chunkSize)
    );
    await Promise.all(
      chunks.map(async (tokensChunk) => {
        await sendNotificationToMultiple(tokensChunk, message);
      })
    );
  });
};

exports.scheduleUnorderedUserNotification72 = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying unordered user..");
    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: { $ne: null },
      createdAt: { $lte: Date.now() - 72 * 60 * 60 * 1000 },
    }).select("firebaseToken");

    const chunkSize = 500;
    let deviceTokens = [];
    for (const user of users) {
      const orderExist = await OrderModel.exists({ userId: user._id });
      if (!orderExist) {
        user.firebaseToken.forEach((token) => {
          deviceTokens.push(token);
        });

        const thirdCoupon = await CouponModel.create({
          couponCode: "DRINK20",
          description: "Get up to 20% off your first order!",
          couponType: "AMOUNT",
          userId: user._id,
          discountPercent: 20,
          discountAmount: 6,
          minOrderAmount: 27,
          expiryDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        await NotificationModel.create({
          title: message.title,
          body: message.body,
          notificationType: "USER",
          identifier: user._id,
        });
      }
    }
    const numChunks = Math.ceil(deviceTokens.length / chunkSize);
    const chunks = Array.from({ length: numChunks }, (_, i) =>
      deviceTokens.slice(i * chunkSize, (i + 1) * chunkSize)
    );
    await Promise.all(
      chunks.map(async (tokensChunk) => {
        await sendNotificationToMultiple(tokensChunk, message);
      })
    );
  });
};

exports.scheduleCartNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying users with items in cart..");
    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: { $ne: null },
      updatedAt: {
        $gte: Date.now() - 9 * 60 * 60 * 1000,
        $lt: Date.now() - 8 * 60 * 60 * 1000,
      },
    })
      .populate("cart")
      .select("_id firebaseToken cart");
    // console.log(users[0].cart)

    const chunkSize = 500;
    let deviceTokens = [];
    users.forEach(async (user) => {
      const { cart, firebaseToken } = user;
      console.log(cart);
      if (cart && cart.cartProducts.length > 0) {
        deviceTokens.push(...firebaseToken);

        await NotificationModel.create({
          title: message.title,
          body: message.body,
          notificationType: "USER",
          identifier: user._id,
        });
      }
    });

    for (let i = 0; i < deviceTokens.length; i += chunkSize) {
      const tokensChunk = deviceTokens.slice(i, i + chunkSize);
      await sendNotificationToMultiple(tokensChunk, message);
    }
  });
};

//for next update --> not Now --> Date-01-03-2023 **Subhajit
exports.scheduleEmptyCanNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Notifying users with empty cans..");
    const users = await UserModel.find({
      isDeleted: false,
      currentLocation: { $ne: null },
    }).select("_id firebaseToken cart");

    const chunkSize = 500;
    let deviceTokens = [];

    for (let user of users) {
      const lastOrder = await OrderModel.findOne(
        {
          user: user._id,
        },
        {},
        {
          sort: {
            createdAt: -1,
          },
        }
      );

      if (lastOrder && lastOrder.emptycans > 1) {
        const daysSinceLastOrder = Math.floor(
          (Date.now() - lastOrder.createdAt) / (1000 * 60 * 60 * 24)
        );

        if (daysSinceLastOrder > 5) {
          const { firebaseToken } = user;
          deviceTokens.push(...firebaseToken);

          await NotificationModel.create({
            title: message.title,
            body: message.body,
            notificationType: "USER",
            identifier: user._id,
          });
        }
      }
    }

    for (let i = 0; i < deviceTokens.length; i += chunkSize) {
      const tokensChunk = deviceTokens.slice(i, i + chunkSize);
      await sendNotificationToMultiple(tokensChunk, message);
    }
  });
};


//Emergency Notification --> all the user
exports.sendAppWorkingNotification = (cronExp, message) => {
  cron.schedule(cronExp, async () => {
    console.log("Sending app working notification to all the user..");

    const users = await UserModel.find({
      isDeleted: false,
    }).select("_id firebaseToken");

    const chunkSize = 500;
    let deviceTokens = [];
    let notificationCount = 0; // Counter variable to keep track of notifications

    for (let user of users) {
      const { firebaseToken } = user;
      deviceTokens.push(...firebaseToken);

      await NotificationModel.create({
        title: message.title,
        body: message.body,
        notificationType: "USER",
        identifier: user._id,
      });

      notificationCount++; // Increment the count for each user
    }

    for (let i = 0; i < deviceTokens.length; i += chunkSize) {
      const tokensChunk = deviceTokens.slice(i, i + chunkSize);
      await sendNotificationToMultiple(tokensChunk, message);
    }

    console.log(`Total users who received the notification: ${notificationCount}`);
  });
};
