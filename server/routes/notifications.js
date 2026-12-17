const express = require("express");
const router = express.Router();

const {
  markNotificationAsRead,
  readNotificationOnClick,
} = require("../services/in-app-notification/notification");

router.put("/updateNotification/:identifierId", markNotificationAsRead);
router.put("/clickNotification/:notificationId", readNotificationOnClick);

module.exports = router;

