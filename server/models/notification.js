const mongoose = require("mongoose");
const NotificationType = require("../services/in-app-notification/notification-type-enum");
const Schema = mongoose.Schema;

const NotificationSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    body: {
      type: String,
    },
    icon: {
      type: String,
      require: false,
    },
    notificationType: {
      type: String,
      enum: NotificationType,
      required: true,
    },
    isNotificationRead: {
      type: Boolean,
      default: false,
    },
    isNotificationClicked: {
      type: Boolean,
      default: false,
    },
    identifier: {
      type: Schema.Types.ObjectId,
      required: false,
    },
    link: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Notification", NotificationSchema);
