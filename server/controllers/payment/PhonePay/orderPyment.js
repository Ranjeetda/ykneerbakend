const { initiatePayment, getRequestOption } = require("./payment");
const TempOrderModel = require('../../../models/order-temp');
const OrderModal = require('../../../models/order');
const UserModel = require('../../../models/user');
const LocationModel = require('../../../models/location');
const CartModel = require('../../../models/cart');
const TransactionHistory = require("../../../models/transaction-history");
const NotificationMessage = require("../../..//services/push-notification/notification-message");
const NotificationModel = require("../../../models/notification");
const { sendNotificationToMultiple } = require("../../../services/push-notification/push-notification");
const moment = require("moment");
const axios = require("axios");
const notificationType = require("../../../services/in-app-notification/notification-type-enum");



/**
 * This controller helps in initiate payment for a order
 * @access    public
 * @url       POST   /api/v1/orders/:orderId/payment
 */
module.exports.orderPayment = async (request, response, next) => {
    try {
        const { orderId } = request.params;
        const { orderAmount, customerId, customerName, customerPhone } = request.body;
        const redirectUrl = `${request.protocol}://${request.get('host')}/api/v1/orders/${orderId}/confirm`;
        const callbackUrl = `${request.protocol}://${request.get('host')}`;
        const redirectMode = "POST";
        console.log(`Initiating payment for order with orderId : ${orderId}`);
        initiatePayment(orderId, orderAmount, customerId, customerName, customerPhone, redirectUrl, redirectMode, callbackUrl)
            .then((res) => {
                startOrderLoop(orderId);
                return response.status(200).json({
                    success: true,
                    message: "payment initiated",
                    data: res.data.instrumentResponse.redirectInfo
                });
            })
            .catch((error) => {
                console.log(`Error in initiating payment for order with orderId ${orderId} in order/PhonePay/orderPayment.js => Error : `, error.response ? error.response.data : error.message);
                return response.status(400).json({
                    success: false,
                    message: "Error while initiating payment",
                    data: error.response ? error.response.data : error.message,
                });
            });
    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/orderPayment.js => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to create Order",
            data: null,
        });
    }
}


const startOrderLoop = async (orderId) => {
    const pollingInterval = 1 * 60 * 1000;
    const maxDuration = 5 * 60 * 1000;
    const startTime = new Date().getTime();

    const intervalId = setInterval(async () => {
        try {
            const options = getRequestOption(orderId);
            const response = await axios.request(options);
            const status = response.data.data.state;

            if (status === 'COMPLETED') {
                console.log(`Payment for order with orderId ${orderId} completed. Confirming order`);
                await phonePayTempToConfirmOrder(orderId);
                clearInterval(intervalId);
            } else if (status === 'FAILED') {
                console.log(`Payment for order with orderId ${orderId} failed.`);
                clearInterval(intervalId);
            } else {
                console.log(`Payment Status for order with orderId ${orderId}: ${status}`);
            }

            // Check if the elapsed time exceeds the maximum duration
            const currentTime = new Date().getTime();
            if (currentTime - startTime > maxDuration && status === 'PENDING') {
                console.log(`Terminating after 5 minutes for order with orderId ${orderId}. Status still pending.`);
                clearInterval(intervalId);
            }
        } catch (error) {
            console.error(`Error checking payment status for order ${orderId}:`, error.message);
        }
    }, pollingInterval);
};


const phonePayTempToConfirmOrder = async (orderId) => {
    const tempOrder = await TempOrderModel.findOne({ orderId: orderId });
    if (!tempOrder) {
        return;
    }
    //create a new order using temp order data
    const createOrder = await OrderModal.create({
        userId: tempOrder.userId,
        locationId: tempOrder.locationId,
        isFirst: tempOrder.isFirst,
        supplierId: tempOrder.supplierId,
        products: tempOrder.products,
        walletMoneyUsed: tempOrder.walletMoneyUsed,
        orderId: tempOrder.orderId,
        orderDateAndTime: tempOrder.orderDateAndTime,
        totalProductQuantity: tempOrder.totalProductQuantity,
        cansForThisOrder: tempOrder.cansForThisOrder,
        slot: tempOrder.slot,
        timeslotStart: tempOrder.timeslotStart,
        timeslotEnd: tempOrder.timeslotEnd,
        fastDeliveryCharges: tempOrder.fastDeliveryCharges,
        floorCharges: tempOrder.floorCharges,
        deliveryFloor: tempOrder.deliveryFloor,
        paymentAmount: tempOrder.paymentAmount,
        finalPaymentAmount: 0,
        currency: tempOrder.currency,
        orderAmount: tempOrder.orderAmount,
        discountAmount: tempOrder.discountAmount,
        paymentType: tempOrder.paymentType,
        paymentStatus: "COMPLETED",
        urgency: tempOrder.urgency,
        instraction: tempOrder.instraction,
        deliveryAddress: tempOrder.deliveryAddress,
        latitude: tempOrder.latitude,
        longitude: tempOrder.longitude,
        atDoor: tempOrder.atDoor,
        isDeleted: tempOrder.isDeleted,
        createdAt: tempOrder.createdAt,
        securityMoney: tempOrder.securityMoney,
        secureProducts: tempOrder.secureProducts,
        cashReceived: tempOrder.finalPaymentAmount
    });
    console.log(createOrder.cashReceived);
    if (!createOrder) {
        console.log("Implement notification....");
    }

    //delete temp order
    await TempOrderModel.deleteOne({ orderId: orderId });

    const user = await UserModel.findOne({ _id: tempOrder.userId }).select(
        "firebaseToken wallet emptyCans cart"
    );
    const location = await LocationModel.findOne({
        _id: tempOrder.locationId,
    }).select("firebaseToken");
    await CartModel.findOneAndUpdate(
        { _id: user.cart },
        {
            $set: {
                isFirstOrder: false,
                discountPercentage: 0,
            },
        }
    );

    user.wallet = user.wallet - createOrder.walletMoneyUsed;

    await user.save();

    if (tempOrder.walletMoneyUsed > 0) {
        const payment = new TransactionHistory({
            amount: tempOrder.walletMoneyUsed,
            description: `Payment for order #${createOrder.orderId}`,
            transactionAction: "DEBIT",
            type: "WALLET",
            userId: tempOrder.userId,
            locationId: tempOrder.locationId,
            link: `orderId:${createOrder._id}`,
        });

        await payment.save();
    }

    if (tempOrder.paymentAmount - tempOrder.walletMoneyUsed > 0) {
        const payment = new TransactionHistory({
            amount: tempOrder.paymentAmount - tempOrder.walletMoneyUsed,
            description: `Payment for order #${createOrder.orderId}`,
            transactionAction: "DEBIT",
            type: "UPI",
            userId: tempOrder.userId,
            locationId: tempOrder.locationId,
            link: `orderId:${createOrder._id}`,
        });

        await payment.save();
    }

    //NOTIFICATION
    //send notification to user
    const userOrderPlacedNotification = new NotificationMessage(
        "Order placed successfully !",
        "HOORAY! Order is placed successfully"
    );

    //add notitfication for user
    if (tempOrder.paymentStatus !== "FAILED") {
        await NotificationModel.create({
            title: userOrderPlacedNotification.title,
            body: userOrderPlacedNotification.body,
            icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/checkout.png",
            notificationType: notificationType.USER,
            identifier: user._id,
            link: `orderId:${createOrder._id}`,
        });
        await sendNotificationToMultiple(
            user.firebaseToken,
            userOrderPlacedNotification,
            "",
            `orderId:${createOrder._id}`
        );

        const todayDate = moment().utcOffset("+05:30").format("YYYY-MM-DD");

        //send supplier notification
        if (createOrder.urgency !== "URGENT") {
            let supplierOrderPlacedNotification;

            if (moment(createOrder.orderDate).isSame(todayDate)) {
                if (createOrder.isFirst === true) {
                    supplierOrderPlacedNotification = new NotificationMessage(
                        `${createOrder.deliveryAddress.name} placed First order`,
                        `You've received an order from ${createOrder.deliveryAddress.street}`
                    );
                } else {
                    supplierOrderPlacedNotification = new NotificationMessage(
                        `${createOrder.deliveryAddress.name} placed a New order`,
                        `You've received an order from ${createOrder.deliveryAddress.street}`
                    );
                }
            } else {
                const date = moment(createOrder.createdAt)
                    .utcOffset("+05:30")
                    .format("Do MMMM");

                if (createOrder.isFirst === true) {
                    supplierOrderPlacedNotification = new NotificationMessage(
                        `${createOrder.deliveryAddress.name} Placed First order`,
                        `You've received an order for ${date} from ${createOrder.deliveryAddress.street}`
                    );
                } else {
                    supplierOrderPlacedNotification = new NotificationMessage(
                        `${createOrder.deliveryAddress.name} Placed a New order`,
                        `You've received an order for ${date} from ${createOrder.deliveryAddress.street}`
                    );
                }
            }

            await NotificationModel.create({
                title: supplierOrderPlacedNotification.title,
                body: supplierOrderPlacedNotification.body,
                notificationType: notificationType.LOCATION,
                identifier: location._id,
                link: `orderId:${createOrder._id}`,
            });
            await sendNotificationToMultiple(
                location.firebaseToken,
                supplierOrderPlacedNotification,
                "order",
                `orderId:${createOrder._id}`
            );
        }
        //supplier urgent order notification
        if (createOrder.urgency === "URGENT") {
            let supplierUrgentOrderNotification;
            if (createOrder.isFirst === true) {
                //send notification to supplier if urgent order and urgent order
                supplierUrgentOrderNotification = new NotificationMessage(
                    `${createOrder.deliveryAddress.name} placed an Urgent First order`,
                    `You've received an urgent order from ${createOrder.deliveryAddress.street}`
                );
            } else {
                //send notification to supplier if urgent order
                supplierUrgentOrderNotification = new NotificationMessage(
                    `${createOrder.deliveryAddress.name} Placed a Urgent order`,
                    `You've received an urgent order from ${createOrder.deliveryAddress.street}`
                );
            }

            //add notitfication for supplier
            await NotificationModel.create({
                title: supplierUrgentOrderNotification.title,
                body: supplierUrgentOrderNotification.body,
                notificationType: notificationType.LOCATION,
                identifier: location._id,
                link: `orderId:${createOrder._id}`,
            });
            //send push notification to supplier
            await sendNotificationToMultiple(
                location.firebaseToken,
                supplierUrgentOrderNotification,
                "urgentOrder",
                `orderId:${createOrder._id}`
            );
        }
    }
};



module.exports.phonePayTempToConfirmOrderApi = async (request, response) => {
    try {
        const { orderId } = request.params;
        await phonePayTempToConfirmOrder(orderId);
        console.log(`Order confirmed...`);
        return response.status(200).json({
            success: true,
            message: "COMPLETED",
            orderId: orderId
        });
    } catch (error) {
        console.log("Error at payment for order in order/PhonePay/orderPayment.js => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to initiate",
            data: null,
        });
    }
}
