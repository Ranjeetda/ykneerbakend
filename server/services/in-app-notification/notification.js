const cron = require("node-cron");
const { default: mongoose } = require("mongoose");
const NotificationModel = require("../../models/notification");

function scheduleDeleteExpiredNotification(cronExp) {
  cron.schedule(cronExp, async () => {
    console.log("deleting expired notification");
    //delete notification that were created 24 hours earlier
    await NotificationModel.deleteMany({
      createdAt: {
        $lte: new Date(new Date().getTime() - 24 * 60 * 60 * 1000),
      },
    });
  });
}

module.exports = scheduleDeleteExpiredNotification;

module.exports.markNotificationAsRead = async (request, response, next) => {
  const { identifierId } = request.params;
  const identifierObjectId = new mongoose.Types.ObjectId(identifierId);
  console.log(identifierObjectId);

  const notifications = await NotificationModel.updateMany(
    {
      identifier: identifierObjectId,
    },
    { isNotificationRead: true },
    { new: true }
  );
  return response.status(200).json({
    success: true,
    message: "Notification Read successfully",
  });
};

module.exports.readNotificationOnClick = async (request, response, next) => {
  const { notificationId } = request.params;
  const notificationObjectId = new mongoose.Types.ObjectId(notificationId)

  const notifications = await NotificationModel.findByIdAndUpdate(
    {
      _id: notificationObjectId,
    },
    { isNotificationClicked: true },
    { new: true }
  );
  return response.status(200).json({
    success: true,
    message: "Notification marked as Clicked and Read successfully",
  });
};
