const crypto = require("crypto");

module.exports.signatureCreation = (data, secretKey) => {
  signatureData =
    data["orderId"] +
    data["orderAmount"] +
    data["referenceId"] +
    data["txStatus"] +
    data["paymentMode"] +
    data["txMsg"] +
    data["txTime"];

  return crypto
    .createHmac("sha256", secretKey)
    .update(signatureData)
    .digest("base64");
};
