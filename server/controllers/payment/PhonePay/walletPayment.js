const UserModel = require('../../../models/user');
const { initiatePayment, getRequestOption } = require('./payment');
const NotificationModel = require("../../../models/notification");
const NotificationMessage = require("../../../services/push-notification/notification-message");
const { sendNotificationToMultiple } = require("../../../services/push-notification/push-notification");
const { addPopUp } = require("../../../services/pop-up/pop-up");
const notificationType = require("../../../services/in-app-notification/notification-type-enum");
const RechargeWalletCoupon = require('../../../models/recharge-wallet-coupon');
const axios = require('axios');
const TransactionHistory = require('../../../models/transaction-history');
const TempWallet = require('../../../models/tempWallet');
/**
 * This controller allows a location to update the user's wallet Balance
 * @access public   role["LOCATION"]
 * @url  PUT  api/v1/payment/:customerId/wallet/phonePay/payment
 */
module.exports.walletPayment = async (request, response) => {
    try {
        const { customerId } = request.params;
        const { orderAmount, coupounId, customerName, customerPhone, orderId } = request.body;
        const redirectUrl = `${request.protocol}://${request.get('host')}/api/v1/users/wallet/phonePay/${orderId}`;
        const redirectMode = "POST";
        const callbackUrl = `${request.protocol}://${request.get('host')}`;
        var cashBack = 0;
        if (coupounId) {
            const coupon = await RechargeWalletCoupon.findOne({ _id: coupounId });
            if (!coupon || orderAmount < coupon.amount) {
                return response.status(400).json({
                    success: false,
                    message: "Invalid Coupon code",
                });
            }
            cashBack = coupon.getExtraMoney;
        }
        console.log(`Initiating payment for walllet recharge of customer with id: ${customerId} and orderId: ${orderId}`);
        initiatePayment(orderId, orderAmount, customerId, customerName, customerPhone, redirectUrl, redirectMode, callbackUrl)
            .then(async (res) => {
                await TempWallet.create({ orderId, userId: customerId, orderAmount, cashBack });
                startWalletLoop(orderId);
                return response.status(200).json({
                    success: true,
                    message: "payment initiated",
                    data: res.data.instrumentResponse.redirectInfo
                });
            })
            .catch((error) => {
                console.log(`Error in initiating payment for wallet recharge of customer with id: ${customerId} in order/PhonePay/walletPayment.js => Error : `, error.response ? error.response.data : error.message);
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
            message: "Server Error! Failed to initiate",
            data: null,
        });
    }
}


const startWalletLoop = async (orderId) => {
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
                await updateUserWalletBalance(orderId);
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


const updateUserWalletBalance = async (orderId) => {
    const transaction = await TempWallet.findOneAndDelete({ orderId });
    if (!transaction) {
        console.log(`Wallet already updated orderId : ${orderId}`);
        return;
    }
    const { userId, orderAmount, cashBack } = transaction;
    const user = await UserModel.findOne({
        _id: userId,
    }).select("wallet currentLocation");
    const { wallet: oldWalletBalance } = user;
    const newWalletBalance = oldWalletBalance + Number(orderAmount) + Number(cashBack);
    const updatedUser = await UserModel.findOneAndUpdate(
        { _id: userId },
        {
            $set: {
                wallet: newWalletBalance,
            },
        },
        { new: true }
    );
    console.log(`Wallet updated for orderId : ${orderId} newWalletBalance : ${newWalletBalance}`);
    const diff = newWalletBalance - oldWalletBalance;
    let userWalletBalanceUpdateNotification;
    if (diff > 0) {
        if (cashBack > 0) {
            userWalletBalanceUpdateNotification = new NotificationMessage(
                "Wallet Balance",
                `Rs ${orderAmount} and cashback ${cashBack} credited in your wallet`
            );
        } else {
            userWalletBalanceUpdateNotification = new NotificationMessage(
                "Wallet Balance",
                `Rs ${orderAmount} credited in your wallet`
            );
        }
    } else {
        userWalletBalanceUpdateNotification = new NotificationMessage(
            "Wallet Balance",
            `Rs ${diff * -1} is debited from wallet`
        );
    }
    if (diff > 0) {
        const payment = new TransactionHistory({
            amount: diff,
            description: cashBack === 0 ? `Wallet money updated` : `Wallet money updated with cashback of ${cashBack}`,
            transactionAction: "CREDIT",
            type: "WALLET",
            userId: userId,
            locationId: user.currentLocation,
        });
        await payment.save();
    } else if (diff < 0) {
        const payment = new TransactionHistory({
            amount: -1 * diff,
            description: `Wallet money updated`,
            transactionAction: "DEBIT",
            type: "WALLET",
            userId: userId,
            locationId: user.currentLocation,
        });
        await payment.save();
    }

    //add notitfication for user
    await NotificationModel.create({
        title: userWalletBalanceUpdateNotification.title,
        body: userWalletBalanceUpdateNotification.body,
        notificationType: notificationType.USER,
        identifier: user._id,
    });
    //send push notification to user
    await sendNotificationToMultiple(
        updatedUser.firebaseToken,
        userWalletBalanceUpdateNotification
    );

    await addPopUp(
        userWalletBalanceUpdateNotification.title,
        userWalletBalanceUpdateNotification.body,
        "USER",
        user._id,
        "TRANSACTION"
    );
};

module.exports.updateUserWalletBalanceApi = async (request, response) => {
    try {
        const { orderId } = request.params;
        await updateUserWalletBalance(orderId);
        return response.status(200).json({
            success: true,
            message: "Wallet Updated Successfully"
        });
    } catch (error) {
        console.log("Error at payment for wallet recharge in payment/PhonePay/orderPayment.js => Error : ", error.message);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to initiate",
            data: null,
        });
    }
}
