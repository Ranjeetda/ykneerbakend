const https = require("https");

const {
  PAYTM_MID,
  PAYTM_KEY,
  PAYTM_WEBSITE,
  PAYTM_CALLBACK_URL,
  PAYTM_HOSTNAME,
} = require("../../configs/config");
/*
 * import checksum generation utility
 * You can get this utility from https://developer.paytm.com/docs/checksum/
 */
const PaytmChecksum = require("paytmchecksum");

module.exports.initiatePaymentPaytm = async (request, response) => {
  const { amount, custId, orderId } = request.body;

  var paytmParams = {};

  paytmParams.body = {
    requestType: "Payment",
    mid: PAYTM_MID,
    websiteName: PAYTM_WEBSITE,
    orderId: orderId,
    // callbackUrl: PAYTM_CALLBACK_URL,
    // callbackUrl: `https://securegw-stage.paytm.in/theia/paytmCallback?ORDER_ID=${orderId}`,
    callbackUrl: `${PAYTM_CALLBACK_URL}?ORDER_ID=${orderId}`,

    txnAmount: {
      value: amount,
      currency: "INR",
    },
    userInfo: {
      custId: custId,
    },
  };

  /*
   * Generate checksum by parameters we have in body
   * Find your Merchant Key in your Paytm Dashboard at https://dashboard.paytm.com/next/apikeys
   */
  PaytmChecksum.generateSignature(
    JSON.stringify(paytmParams.body),
    PAYTM_KEY
  ).then(function (checksum) {
    paytmParams.head = {
      signature: checksum,
    };

    var post_data = JSON.stringify(paytmParams);

    var options = {
      /* for Staging */
      //   hostname: "securegw-stage.paytm.in",

      /* for Production */
      // hostname: 'securegw.paytm.in',
      hostname: PAYTM_HOSTNAME,

      port: 443,
      path: `/theia/api/v1/initiateTransaction?mid=${PAYTM_MID}&orderId=${orderId}`,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": post_data.length,
      },
    };

    var response_paytm = "";
    var post_req = https.request(options, function (post_res) {
      post_res.on("data", function (chunk) {
        response_paytm += chunk;
      });

      post_res.on("end", function () {
        // console.log('Response: ', response_paytm);
        response.status(200).json({
          success: true,
          message: "Payment initiation status",
          data: JSON.parse(response_paytm),
        });
      });
    });
    console.log(orderId);
    post_req.write(post_data);
    post_req.end();
  });
};
