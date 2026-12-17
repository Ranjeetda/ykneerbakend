const crypto = require('crypto');
const axios = require('axios');
const { MERCHANT_ID, SALT_KEY, PHONEPAY_URL } = require("../../configs/config");

module.exports.checkStatus = async (req, res, next) => {
    try {
        const merchantTransactionId = req.params.orderId;
        const merchantId = MERCHANT_ID;
        const keyIndex = 1;
        const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}` + SALT_KEY;
        const sha256 = crypto.createHash('sha256').update(string).digest('hex');
        const checksum = sha256 + "###" + keyIndex;
        console.log("Payment status check...");
        const options = {
            method: 'GET',
            url: `${PHONEPAY_URL}/status/${merchantId}/${merchantTransactionId}`,
            headers: {
                accept: 'application/json',
                'Content-Type': 'application/json',
                'X-VERIFY': checksum,
                'X-MERCHANT-ID': merchantId
            }
        };

        const response = await axios(options);
        if (response.data.data.state === "COMPLETED") {
            console.log(`middleware=>Payment for order with orderId ${merchantTransactionId} completed. Confirming order`);
            return next();
        } else if (response.data.data.state === "PENDING") {
            console.log(`middleware=>Payment for order with orderId ${merchantTransactionId} Pending.`);
            return res.status(400).json({
                success: false,
                status: "Processing",
                message: "Payment is under processing"
            });
        } else {
            console.log(`middleware=>Payment for order with orderId ${merchantTransactionId} Failed.`);
            return res.status(400).json({
                success: false,
                status: "FAILED",
                message: "Payment failure"
            });
        }
    } catch (error) {
        console.log("Error at payment in check payment status middleware => Error : ", error.message);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to check status",
            data: null,
        });
    }
};

