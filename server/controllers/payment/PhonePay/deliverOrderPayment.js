const { initiatePayment, getRequestOption } = require("./payment");
const OrderModal = require('../../../models/order');
const DeliveryTransaction = require("../../../models/deliveryTransaction");
const axios = require("axios");

// Genarate random orderId by timesStamp and random 2 letters -> 1678546282737SB
const createTransactionId = () => {
    const randomLetters1 = String.fromCharCode(
        Math.floor(Math.random() * 26) + 65
    );
    const randomLetters2 = String.fromCharCode(
        Math.floor(Math.random() * 25) + 66
    );
    const randomLetters3 = String.fromCharCode(
        Math.floor(Math.random() * 26) + 65
    );
    return `${new Date().getTime()}${randomLetters1}${randomLetters2}${randomLetters3}`.toUpperCase();
}

//Initiate payment for payment at deliverytime
module.exports.deliverOrderPayment = async (request, response, next) => {
    try {
        const { orderId } = request.params;
        const { emptyCans, cashCollected, deliveryFloor, isLiftAvailable, finalPaymentAmount, floorCharges } = request.body;
        const order = await OrderModal.findOne({ _id: orderId });
        if (!order) {
            console.log(`Error in initiating payment for order for deliverywith orderId ${order.orderId} in order/PhonePay/deliverOrderPayment.js => Error : Cannot find Order`);
            return response.status(400).json({
                success: false,
                message: "Cannot find Order",
                data: null,
            });
        }
        const transactionId = createTransactionId();
        await DeliveryTransaction.create({
            orderId,
            userId: order.userId,
            transactionId,
            emptyCans,
            cashCollected: cashCollected ? cashCollected : finalPaymentAmount,
            deliveryFloor,
            isLiftAvailable,
            finalPaymentAmount,
            floorCharges
        });
        const redirectUrl = `${request.protocol}://${request.get('host')}/api/v1/orders/delivery/confirm/${transactionId}`;
        const callbackUrl = `${request.protocol}://${request.get('host')}`;
        const redirectMode = "POST";
        console.log(`Initiating payment for order with orderId : ${order.orderId}  with transactionId : ${transactionId}`);
        initiatePayment(transactionId, cashCollected ? cashCollected : finalPaymentAmount, order.userId, order.deliveryAddress.name, order.deliveryAddress.phoneNo, redirectUrl, redirectMode, callbackUrl)
            .then((res) => {
                startLoop(transactionId);
                return response.status(200).json({
                    success: true,
                    message: "payment initiated",
                    transactionId: transactionId,
                    data: res.data.instrumentResponse.redirectInfo
                });
            })
            .catch((error) => {
                console.log(`Error in initiating payment for order with orderId ${order.orderId} in order/PhonePay/deliverOrderPayment.js => Error : `, error.response ? error.response.data : error.message);
                return response.status(400).json({
                    success: false,
                    message: "Error while initiating payment",
                    data: error.response ? error.response.data : error.message,
                });
            });
    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/deliverOrderPayment.js => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to initialized payment",
            data: null,
        });
    }
}


const startLoop = async (transactionId) => {
    const pollingInterval = 10 * 1000;
    const maxDuration = 5 * 60 * 1000;
    const startTime = new Date().getTime();

    const intervalId = setInterval(async () => {
        try {
            const options = getRequestOption(transactionId);
            const response = await axios.request(options);
            const status = response.data.data.state;

            if (status === 'COMPLETED') {
                console.log(`Payment for order with orderId ${transactionId} completed. Confirming order`);
                await phonePayConfirmOrderDelivery(transactionId);
                clearInterval(intervalId);
            } else if (status === 'FAILED') {
                console.log(`Payment for order with orderId ${transactionId} failed.`);
                clearInterval(intervalId);
            } else {
                console.log(`Payment Status for order with orderId ${transactionId}: ${status}`);
            }

            // Check if the elapsed time exceeds the maximum duration
            const currentTime = new Date().getTime();
            if (currentTime - startTime > maxDuration && status === 'PENDING') {
                console.log(`Terminating after 5 minutes for order with orderId ${transactionId}. Status still pending.`);
                clearInterval(intervalId);
            }
        } catch (error) {
            console.error(`loop=>Error checking payment status for order ${transactionId}:`, error.message);
        }
    }, pollingInterval);
};





const phonePayConfirmOrderDelivery = async (transactionId) => {
    try {
        const deliveryTransaction = await DeliveryTransaction.findOne({ transactionId });
        if (!deliveryTransaction || deliveryTransaction.status === "SUCCESS") {
            console.log(`Order with orderId : ${deliveryTransaction.orderId} is already delivered !`);
            return;
        }
        const { orderId, emptyCans, cashCollected, deliveryFloor, isLiftAvailable, finalPaymentAmount, floorCharges } = deliveryTransaction;
        // confirmOrderDelivery(orderId, "UPI", emptyCans, cashCollected, deliveryFloor, isLiftAvailable, finalPaymentAmount, floorCharges)
        //     .then(async () => {
        //         console.log(`Order with orderId : ${orderId} is successfully delivered !`);
        //         deliveryTransaction.status = "SUCCESS"
        //         await deliveryTransaction.save();
        //     })
        //     .catch((error) => {
        //         console.log("Error at confirmOrderDelivery in order/order => Error : ", error);
        //     })
    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/deliverOrderPayment.js => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to update status",
            data: null,
        });
    }

};


module.exports.phonePayConfirmOrderDeliveryApi = async (request, response) => {
    try {
        const { orderId } = request.params;
        await phonePayConfirmOrderDelivery(orderId);
        return response.status(200).json({
            success: true,
            message: "COMPLETED",
            orderId: orderId
        });
    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/deliverOrderPayment.js => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to update status",
            data: null,
        });
    }
}
