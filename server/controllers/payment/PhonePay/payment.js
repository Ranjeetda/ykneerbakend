const axios = require("axios");
const crypto = require('crypto');
const { PHONEPAY_URL, MERCHANT_ID, SALT_KEY } = require('../../../configs/config');
/**
 * This controller helps in generating token for online payment
 * @access private
 * @url = POST  /api/v1/payment/initiatePayment
 */

module.exports.initiatePayment = (orderId, orderAmount, customerId, customerName, customerPhone, redirectUrl, redirectMode, callbackUrl) => {
    return new Promise(async (resolve, reject) => {
        try {
            const data = {
                merchantId: MERCHANT_ID,
                merchantTransactionId: orderId,
                merchantUserId: customerId,
                name: customerName,
                amount: orderAmount * 100,
                redirectUrl: redirectUrl,
                redirectMode: redirectMode,
                callbackUrl: callbackUrl,
                mobileNumber: customerPhone,
                paymentInstrument: {
                    type: 'PAY_PAGE'
                }
            };
            const payload = JSON.stringify(data);
            const payloadMain = Buffer.from(payload).toString('base64');
            const keyIndex = 1;
            const string = payloadMain + '/pg/v1/pay' + SALT_KEY;
            const sha256 = crypto.createHash('sha256').update(string).digest('hex');
            const checksum = sha256 + '###' + keyIndex;
            const options = {
                method: 'POST',
                url: `${PHONEPAY_URL}/pay`,
                headers: { 'accept': 'application/json', 'Content-Type': 'application/json', 'X-VERIFY': checksum },
                data: {
                    request: payloadMain
                }
            };
            try {
                const apiResponse = await axios(options);
                resolve(apiResponse.data);
            } catch (err) {
                reject(err);
            }
        } catch (error) {
            reject(error);
        }
    });
};


/**
 * This controller helps in varifying the payment
 * @access private
 * @url = POST  /api/v1/payment/verifyPayement
 */
module.exports.checkStatus = async (req, res) => {
    const merchantTransactionId = req.params.transactionId;
    const merchantId = MERCHANT_ID;
    const keyIndex = 1;
    const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}` + SALT_KEY;
    const sha256 = crypto.createHash('sha256').update(string).digest('hex');
    const checksum = sha256 + "###" + keyIndex;

    const options = {
        method: 'GET',
        url: `${PHONEPAY_URL}/status/${merchantId}/${merchantTransactionId}`,
        headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
            'X-VERIFY': checksum,
            'X-MERCHANT-ID': `${merchantId}`
        },
        data: {
            sessionTimeout: 3000
        }
    };

    // CHECK PAYMENT TATUS
    axios.request(options).then(async (response) => {
        if (response.data.data.state === "COMPLETED") {
            console.log(`Payment status for orderId ${merchantTransactionId} is Completed`);
            return res.status(200).json({
                success: true,
                message: "payment sucess"
            });
        } else {
            console.log(`Payment status for orderId ${merchantTransactionId} is not Completed`);
            return res.status(400).json({
                success: false,
                message: "payment fail"
            });
        }
    })
        .catch((error) => {
            console.log("Error in fetching payment status. Error :", error.message);
            return res.status(400).json({
                success: false,
                message: "payment Failure"
            });
        });
};



module.exports.getRequestOption = (orderId) => {
    const merchantTransactionId = orderId;
    const merchantId = MERCHANT_ID;
    const keyIndex = 1;
    const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}` + SALT_KEY;
    const sha256 = crypto.createHash('sha256').update(string).digest('hex');
    const checksum = sha256 + '###' + keyIndex;

    const options = {
        method: 'GET',
        url: `${PHONEPAY_URL}/status/${merchantId}/${merchantTransactionId}`,
        headers: {
            accept: 'application/json',
            'Content-Type': 'application/json',
            'X-VERIFY': checksum,
            'X-MERCHANT-ID': `${merchantId}`,
        },
    };
    return options;
};


module.exports.startPayment = async (request, response) => {
    try {
        console.log(request.body);
        const { orderId, orderAmount, customerId, customerName, customerPhone } = request.body;
        const redirectUrl = `${request.protocol}://${request.get('host')}/api/v1/payments/verifyPayment-phonePay/${orderId}/confirm`;
        const callbackUrl = `${request.protocol}://${request.get('host')}`;
        const redirectMode = "POST";
        const data = {
            merchantId: MERCHANT_ID,
            merchantTransactionId: orderId,
            merchantUserId: customerId,
            name: customerName,
            amount: orderAmount * 100,
            redirectUrl: redirectUrl,
            redirectMode: redirectMode,
            callbackUrl: callbackUrl,
            mobileNumber: customerPhone,
            paymentInstrument: {
                type: "UPI_QR"
            }
        };
        const payload = JSON.stringify(data);
        const payloadMain = Buffer.from(payload).toString('base64');
        const keyIndex = 1;
        const string = payloadMain + '/pg/v1/pay' + SALT_KEY;
        const sha256 = crypto.createHash('sha256').update(string).digest('hex');
        const checksum = sha256 + '###' + keyIndex;
        const options = {
            method: 'POST',
            url: `${PHONEPAY_URL}/pay`,
            headers: { 'accept': 'application/json', 'Content-Type': 'application/json', 'X-VERIFY': checksum },
            data: {
                request: payloadMain
            }
        };
        try {
            const apiResponse = await axios(options);
            console.log(response);
            return response.status(200).json({
                success: true,
                message: "COMPLETED",
                data: apiResponse.data
            });
        } catch (error) {
            console.log("Error at payment for order in order/PhonePay/orderPayment.js => Error : ", error.response.data);
            return response.status(500).json({
                success: false,
                message: "Gateway error! Failed to initiate",
                data: null,
            });
        }

    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/orderPayment.js => Error : ", error.message);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to initiate",
            data: null,
        });
    }
}
