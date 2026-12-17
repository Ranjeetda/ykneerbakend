const https = require('https');
/**
* import checksum generation utility
* You can get this utility from https://developer.paytm.com/docs/checksum/
*/
const PaytmChecksum = require('paytmchecksum');

module.exports.verifyPaymentPaytm = async (request, response) => {
    const { PAYTM_MID, PAYTM_KEY } = require("../../configs/config")
    const { orderId } = request.body

    /* initialize an object */
    var paytmParams = {};

    /* body parameters */
    paytmParams.body = {

        /* Find your MID in your Paytm Dashboard at https://dashboard.paytm.com/next/apikeys */
        "mid": PAYTM_MID,

        /* Enter your order id which needs to be check status for */
        "orderId": orderId,
    };

    /**
    * Generate checksum by parameters we have in body
    * Find your Merchant Key in your Paytm Dashboard at https://dashboard.paytm.com/next/apikeys 
    */
    PaytmChecksum.generateSignature(JSON.stringify(paytmParams.body), PAYTM_KEY).then(function (checksum) {
        /* head parameters */
        paytmParams.head = {

            /* put generated checksum value here */
            "signature": checksum
        };

        /* prepare JSON string for request */
        var post_data = JSON.stringify(paytmParams);

        var options = {

            /* for Staging */
            hostname: 'securegw-stage.paytm.in',

            /* for Production */
            // hostname: 'securegw.paytm.in',

            port: 443,
            path: '/v3/order/status',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': post_data.length
            }
        };

        // Set up the request
        var response_paytm = "";
        var post_req = https.request(options, function (post_res) {
            post_res.on('data', function (chunk) {
                response_paytm += chunk;
            });

            post_res.on('end', function () {
                response.status(200).json({
                    success: true,
                    message: "Payment verification status",
                    data: JSON.parse(response_paytm),
                });
            });
        });

        // post the data
        post_req.write(post_data);
        post_req.end();
    });
}


