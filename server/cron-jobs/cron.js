const NotificationMessage = require("../services/push-notification/notification-message");
const scheduleDeleteExpiredNotification = require("../services/in-app-notification/notification");

const {
  scheduleSupplierSalesNotification,
  scheduleUserShareNotification,
  scheduleTest,
  scheduleUnAddedUserNotification,
  scheduleUnorderedUserNotification24,
  scheduleUnorderedUserNotification48,
  scheduleUnorderedUserNotification72,
  scheduleCartNotification,
  sendAppWorkingNotification
} = require("../services/push-notification/schedule");
const deleteExpiredNotifications = require("../services/in-app-notification/notification");

//on monday of every week
const supplierWeeklySalesNotification = new NotificationMessage(
  "Weekly sales report",
  "ATTENTION! Your weekly Sales and Revenue data is ready"
);
const userShareMessage = new NotificationMessage(
  "Enjoying the app? ",
  "Invite your friends to experience a whole new way to order water"
);
const userAddSupplierMessage = new NotificationMessage(
  "Add a supplier",
  "UGH!! No supplier is added from your area"
);
const unorderedUserNotification24 = new NotificationMessage(
  "Get up to 10% off your first order!",
  "Don't miss out on high-quality water! Use code FIRSTDROP at checkout and get up to 10% off your first order. Order now!"
);
const unorderedUserNotification48 = new NotificationMessage(
  "Get up to 15% off your first order",
  "Haven't ordered yet? Use code WATER15 at checkout and save up to 15% on your first order. Order now!"
);
const unorderedUserNotification72 = new NotificationMessage(
  "Your first order is on YkNeer!",
  "This is your last chance to redeem your special offer-place your first order now and get up to 20% off using code DRINK20"
);
const cartNotificationMessage = new NotificationMessage(
  "Items in your cart",
  "You have items in your cart. Please complete your order"
);
const appIssueNotificationMessage = new NotificationMessage(
  "App issue resolved",
  "Our app issues have been resolved and You can now placed your order with YkNeer"
)

const rainNotificationMessage = new NotificationMessage(
  "⏳ Delivery Delay ⏳",
  "🌧️ Rain-kissed Delivery: Our Journey Takes a Moment to Enjoy the Shower. ☔"
)

const {
  orderAllocationChron,
  automaticShiftOrdersSlot,
} = require("../controllers/order/chron");

function initCron() {
  //scheduleTest()
  //Schedule notification

  //supplier weekly sales notification
  scheduleSupplierSalesNotification(
    "5 8 * * 0",
    supplierWeeklySalesNotification
  );
  //share app,twice every month
  scheduleUserShareNotification("0 2 */15 * *", userShareMessage);

  //add supplier notification, once in two days
  scheduleUnAddedUserNotification("0 23 */2 * *", userAddSupplierMessage);

  //delete expired notifications every 6 hours
  scheduleDeleteExpiredNotification("0 */6 * * *");

  //unOdrderd user notification from after 24hrs of onBoarding --> Every day at 12:00 PM
  scheduleUnorderedUserNotification24(
    "0 12 * * *",
    unorderedUserNotification24
  );
  scheduleUnorderedUserNotification48(
    "0 12 * * *",
    unorderedUserNotification48
  );
  scheduleUnorderedUserNotification72(
    "0 12 * * *",
    unorderedUserNotification72
  );

  //notification on app resolve ==> manualy sendind
  // sendAppWorkingNotification("*/30 * * * * *", appIssueNotificationMessage)

  // cart Notification
  scheduleCartNotification("0 */1 * * *", cartNotificationMessage);

  // automatic order allocation chron
  // runs at every hour i.e. 10:00 , 11:00 , 12:00 ,1:00
  orderAllocationChron("0 00 * * * *");

  automaticShiftOrdersSlot("0 00 * * * *");
}

module.exports = initCron;
