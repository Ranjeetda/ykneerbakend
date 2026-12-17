const admin = require("firebase-admin");

exports.sendNotificationToDevice = async (deviceToken, message) => {
  try {
    if (!deviceToken) return;

    const payload = {
      notification: {
        title: message.title,
        body: message.body,
      },
      tokens: deviceToken,
    };

    const res = await admin.messaging().sendToDevice(payload, false);

    return true;
  } catch (err) {
    console.log("Failed to send notification ", err);
    return false;
  }
};

exports.sendNotificationToMultiple = async (
  deviceTokens,
  message,
  route = "",
  link = "",
) => {
  try {
    if (!deviceTokens) return;
    if (!deviceTokens.length) return;

    deviceTokens = deviceTokens.filter((token) => token != null);
    
    const payload = {
      "type": "post_like",
      data: {
        title: message.title,
        body: message.body,
        route: route,
        link: link,
        click_action: "FLUTTER_NOTIFICATION_CLICK",
      },
      tokens: deviceTokens,
    };

    const res = await admin.messaging().sendMulticast({
      tokens: deviceTokens,
      notification: {
        title: message.title,
        body: message.body,
      },
    });

    return true;
  } catch (err) {
    console.log("Failed to send notification ", err);
    return false;
  }
};
