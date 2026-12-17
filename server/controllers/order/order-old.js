const { v4: uuidv4 } = require("uuid");
const OrderModal = require("../../models/order");
const UserModel = require("../../models/user");
const ProductModel = require("../../models/product");
const DeliveryBoyModel = require("../../models/deliveryBoy");
const SupplierModel = require("../../models/supplier");
const ReviewModel = require("../../models/review");
const LocationModel = require("../../models/location");
const CartModel = require("../../models/cart");
const moment = require("moment");
const NotificationModel = require("../../models/notification");

const {
    sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");
const NotificationMessage = require("../../services/push-notification/notification-message");
const pdf = require("html-pdf");
const { uploadFileToS3 } = require("../../services/s3-service/upload");

const ejs = require("ejs");

const path = require("path");
const config = require("../../configs/config");
const {
    COMMISSION_PERCENT,
    FIRST_ORDER_DISCOUNT,
} = require("../../configs/config");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const { completedOrders } = require("../../services/order/order");
const { addPopUp } = require("../../services/pop-up/pop-up");

/**
 * This controller helps in creating a order
 * @access public   role["USER"]
 * @url = POST  /api/v1/order/
 */

/// code added to get security money  Junaid
module.exports.getSecurityMoney = async (request, response, next) => {
    try {
        const { supplierId } = request.params;

        // const orders = await OrderModal.findOne({ _id: orderId });
        //console.log(orders, "order")
        //const { supplierId, locationId } = request.body;
        // console.log(request.body);

        let forSecurityMoney = await LocationModel.findOne({ supplierId: supplierId });

        console.log(forSecurityMoney)
        let securityMoney = 0;
        if (forSecurityMoney.securityDepositAmount) {
            securityMoney = forSecurityMoney.securityDepositAmount;
        }
        else {
            securityMoney = 0; //asdf2
        }

        return response.status(200).json({
            success: true,
            message: "Security Money sent successfully!",
            data: securityMoney,
        });


    } catch (err) {
        console.log(err, "security Money");
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to send",
            data: null,
        })
    }
}

////////

module.exports.addOrder = async (request, response, next) => {
    // console.log(request.body);
    try {
        //console.log(request.body);
        const {
            userId,
            locationId,
            supplierId,
            products,
            slot,
            paymentStatus,
            paymentType,
            urgency,
            atDoor,
            latitude,
            longitude,
            timeslotStart,
            currency,
            timeslotEnd,
            deliveryAddress,
            orderDate,
        } = request.body;

        const orderId = new Date().getTime();

        /**
         * checking the orderDate and if the order is for some other day than today then
         * assigning that date to createdAt field
         */
        const todayDate = moment().utcOffset("+05:30").format("YYYY-MM-DD");
        let createdAt;
        if (moment(orderDate).isSame(todayDate)) {
            createdAt = moment().toISOString();
        } else {
            createdAt = moment(orderDate).utcOffset("+05:30").toISOString();
        }

        const location = await LocationModel.findOne({ _id: locationId }).select(
            "firebaseToken fastDeliveryCharges"
        );

        const itemArray = [];
        // fetching product and creating products field for order
        const totalProductQuantity = products.length;
        let paymentAmount = 0;
        let totalCans = 0;
        for (let i = 0; i < products.length; i++) {
            // creating object for products array
            const itemObject = {};
            const product = await ProductModel.findOne({
                _id: products[i].productId,
            });
            const remainingQuantity = product.quantity;
            const threshold = product.threshold;
            const floorDependentCharges = product.floorDependentCharges;
            const fromFloor = product.fromFloor;
            const floorCharges = product.floorCharges;

            // updating quantity of product
            if (paymentStatus !== "FAILED") {
                await ProductModel.findByIdAndUpdate(
                    { _id: products[i].productId },
                    {
                        $set: {
                            quantity: remainingQuantity - products[i].productQty,
                        },
                    }
                );
                if (
                    remainingQuantity - products[i].productQty <=
                    Math.floor(threshold / 20)
                ) {
                    // send notification
                    const supplierThresholdNotification = new NotificationMessage(
                        "Threshold limit",
                        "About to reach threashold limit"
                    );
                    //add notitfication for user
                    await NotificationModel.create({
                        title: supplierThresholdNotification.title,
                        body: supplierThresholdNotification.body,
                        notificationType: notificationType.LOCATION,
                        identifier: location._id,
                    });
                    //send push-notification
                    await sendNotificationToMultiple(
                        location.firebaseToken,
                        supplierThresholdNotification
                    );
                }
            }

            // checking if any product of requested order is of type water Can or thermal can
            if (product.type === "Water Can" || product.type === "Thermal Can") {
                totalCans = totalCans + products[i].productQty;
            }

            // calculating extra floor charges
            if (deliveryAddress.floor - fromFloor >= 0) {
                itemObject["floorCharges"] = floorCharges * products[i].productQty;
            } else {
                itemObject["floorCharges"] = 0;
            }

            itemObject["productId"] = products[i].productId;
            itemObject["productQty"] = products[i].productQty;
            itemObject["unitPrice"] = product.unitPrice;
            itemObject["totalPrice"] =
                product.unitPrice * products[i].productQty + itemObject["floorCharges"];
            paymentAmount = paymentAmount + itemObject["totalPrice"];
            itemArray.push(itemObject);
        }

        const user = await UserModel.findOne({ _id: userId }).select(
            "firebaseToken wallet emptyCans cart"
        );

        // calculating fast delivery charges
        let finalPaymentAmount = paymentAmount;
        let fastDeliveryCharges = 0;
        if (urgency === "URGENT") {
            finalPaymentAmount += location.fastDeliveryCharges;
            fastDeliveryCharges = location.fastDeliveryCharges;
        }
        //  console.log(finalPaymentAmount);
        //finalPaymentAmount += (COMMISSION_PERCENT / finalPaymentAmount) * 100; // commission
        //  console.log(finalPaymentAmount);

        // user's wallet handling if COD
        //console.log(user);
        // if users first order
        const fetchedCart = await CartModel.findOne({ _id: user.cart });
        let discountAmount;
        let isFirst = fetchedCart.isFirstOrder;
        if (fetchedCart.isFirstOrder) {
            if (finalPaymentAmount < 40) {
                discountAmount = (FIRST_ORDER_DISCOUNT / 100) * finalPaymentAmount;
            } else discountAmount = 20;

            let securityMoney = 0; //asdf2

            /// code added by Junaid   ////
            const forSecurityMoney = await LocationModel.findOne({ supplierId: supplierId });
            if (forSecurityMoney.securityDepositAmount) {
                securityMoney = forSecurityMoney.securityDepositAmount;
            }
            else {
                securityMoney = 0; //asdf2
            }
            // finalPaymentAmount = finalPaymentAmount - discountAmount + securityMoney;
            finalPaymentAmount = finalPaymentAmount + securityMoney;

            /////////

            //////
            //finalPaymentAmount = finalPaymentAmount - discountAmount;

            /* if(!await completedOrders(userId)){
            
          }*/
            //       await CartModel.findOneAndUpdate(
            //         { _id: user.cart },
            //         {
            //           $set: {
            //             isFirstOrder: false,
            //             discountPercentage: 0,
            //           },
            //         }
            //       );

        }
        discountAmount = 0;

        let walletMoneyUsed = 0;
        if (paymentType === "COD") {
            let prevFinalPayment = finalPaymentAmount;

            if (prevFinalPayment <= user.wallet) {
                finalPaymentAmount = 0;
                user.wallet = user.wallet - prevFinalPayment;
                walletMoneyUsed = prevFinalPayment;
            } else {
                if (user.wallet > 0) {
                    finalPaymentAmount -= user.wallet;
                    walletMoneyUsed = user.wallet;
                    //user.wallet = 0;
                    // walletMoneyUsed=user.wallet;
                    user.wallet = -finalPaymentAmount;
                } else {
                    user.wallet -= finalPaymentAmount;
                }
            }
        }

        // creating and saving order in database
        const createdOrder = await OrderModal.create({
            userId,
            locationId,
            supplierId,
            products: itemArray,
            orderId,
            totalProductQuantity: totalProductQuantity,
            fastDeliveryCharges,
            isFirst: isFirst,
            walletMoneyUsed: walletMoneyUsed,
            cansForThisOrder: totalCans,
            paymentAmount,
            finalPaymentAmount,
            discountAmount: discountAmount,
            paymentStatus: finalPaymentAmount === 0 ? "COMPLETED" : paymentStatus,
            paymentType,
            urgency,
            atDoor,
            deliveryAddress,
            latitude,
            longitude,
            slot,
            currency,
            timeslotStart,
            timeslotEnd,
            orderAmount: paymentAmount + fastDeliveryCharges,
            createdAt: createdAt,
        });

        if (!createdOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to create order!",
                data: null,
            });
        }
        ///// code added by Junaid

        await CartModel.findOneAndUpdate(
            { _id: user.cart },
            {
                $set: {
                    isFirstOrder: false,
                    discountPercentage: 0,
                },
            }
        );
        //////

        await user.save();

        //NOTIFICATION
        //send notification to user
        const userOrderPlacedNotification = new NotificationMessage(
            "Order placed successfully !",
            "HURRAH! Order is placed successfully"
        );

        //add notitfication for user
        if (paymentStatus !== "FAILED") {
            await NotificationModel.create({
                title: userOrderPlacedNotification.title,
                body: userOrderPlacedNotification.body,
                notificationType: notificationType.USER,
                identifier: user._id,
            });
            await sendNotificationToMultiple(
                user.firebaseToken,
                userOrderPlacedNotification
            );

            //send supplier notification
            if (urgency !== "URGENT") {
                let supplierOrderPlacedNotification;

                if (moment(orderDate).isSame(todayDate)) {
                    supplierOrderPlacedNotification = new NotificationMessage(
                        "New order",
                        "You've received an order"
                    );
                } else {
                    const date = moment(createdAt).utcOffset("+05:30").format("Do MMMM");

                    supplierOrderPlacedNotification = new NotificationMessage(
                        "New order",
                        `You've received an order for ${date}`
                    );
                }

                await NotificationModel.create({
                    title: supplierOrderPlacedNotification.title,
                    body: supplierOrderPlacedNotification.body,
                    notificationType: notificationType.LOCATION,
                    identifier: location._id,
                });
                await sendNotificationToMultiple(
                    location.firebaseToken,
                    supplierOrderPlacedNotification,
                    "order"
                );
            }
            //supplier urgent order notification
            if (urgency === "URGENT") {
                //send notification to supplier if urgent order
                const supplierUrgentOrderNotification = new NotificationMessage(
                    "Urgent order",
                    `You've received an urgent order`
                );

                //add notitfication for supplier
                await NotificationModel.create({
                    title: supplierUrgentOrderNotification.title,
                    body: supplierUrgentOrderNotification.body,
                    notificationType: notificationType.LOCATION,
                    identifier: location._id,
                });
                //send push notification to supplier
                await sendNotificationToMultiple(
                    location.firebaseToken,
                    supplierUrgentOrderNotification,
                    "urgentOrder"
                );
            }
        }

        return response.status(200).json({
            success: true,
            message: "Order created successfully!",
            data: createdOrder,
        });
    } catch (error) {
        console.log("Error at addOrder in order/order => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to create Order",
            data: null,
        });
    }
};

/**
 * This controller helps in cancelling the order and refunding the balance to user's wallet
 * @access    public
 * @url       PUT   /api/v1/order/:orderId/cancel
 */
module.exports.cancelOrder = async (request, response, next) => {
    try {
        const { orderId } = request.params;
        const { reason, comments } = request.body;

        const updatedOrder = await OrderModal.findOne({ _id: orderId });

        const isAssigned = updatedOrder.status == "ASSIGNED" ? true : false;

        if (updatedOrder.status === "DELIVERED") {
            return response.status(400).json({
                success: false,
                message: "Cannot cancel this order as its already been delivered!",
                data: null,
            });
        }

        updatedOrder.status = "CANCELLED";
        updatedOrder.cancellationReason = reason;
        updatedOrder.cancellationComments = comments;
        await updatedOrder.save();

        if (!updatedOrder) {
            return response.status(404).json({
                success: false,
                message: "Failed to find order or orderId does not exists!",
                data: null,
            });
        }

        let creditAmount = 0;
        if (updatedOrder.paymentType === "UPI") {
            creditAmount = updatedOrder.orderAmount;
        } else if (updatedOrder.walletMoneyUsed > 0) {
            creditAmount =
                updatedOrder.walletMoneyUsed + updatedOrder.finalPaymentAmount;
        }

        const updatedUser = await UserModel.findOneAndUpdate(
            { _id: updatedOrder.userId },
            {
                $inc: {
                    wallet: creditAmount,
                },
            },
            {
                new: true,
            }
        );

        if (!updatedUser) {
            return response.status(404).json({
                success: false,
                message: "Failed to find user or user does not exists!",
                data: null,
            });
        }

        const userOrderCancelledNotification = new NotificationMessage(
            "Order cancelled",
            "Your order was cancelled successfully"
        );

        const deliveryBoyOrderCancelledNotification = new NotificationMessage(
            "Order cancelled",
            "An order has been cancelled "
        );

        await NotificationModel.create({
            title: userOrderCancelledNotification.title,
            body: userOrderCancelledNotification.body,
            notificationType: notificationType.USER,
            identifier: updatedUser._id,
        });

        await sendNotificationToMultiple(
            updatedUser.firebaseToken,
            userOrderCancelledNotification
        );

        if (isAssigned) {
            const employee = await DeliveryBoyModel.findOne({
                _id: updatedOrder.deliveryBoyId,
            }).select("firebaseToken");

            await NotificationModel.create({
                title: deliveryBoyOrderCancelledNotification.title,
                body: deliveryBoyOrderCancelledNotification.body,
                notificationType: notificationType.EMPLOYEE,
                identifier: employee._id,
            }),
                await sendNotificationToMultiple(
                    employee.firebaseToken,
                    deliveryBoyOrderCancelledNotification
                );
        }

        return response.status(200).json({
            success: true,
            message:
                "Order Cancelled Successfully! User Wallet updated successfully!",
            data: null,
        });
    } catch (error) {
        console.log("Error at cancelOrder in order/order => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to cancel Order!",
            data: error,
        });
    }
};

/**
 * This controller gets individual order by orderId
 * @access  public  role["USER","LOCATION","EMPLOYEE"]
 * @url = GET   /api/v1/order/:orderId
 */
module.exports.getOrderById = async (request, response, next) => {
    try {
        const { orderId } = request.params;

        // finding order by orderId and returning it
        const fetchedOrder = await OrderModal.findOne({
            _id: orderId,
            isDeleted: false,
        })
            .populate("userId", "name phone")
            .populate("locationId", "name email phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone")
            .populate("reviewId");

        if (!fetchedOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to find order or orderId does not exists!",
                data: null,
            });
        }
        return response.status(200).json({
            success: true,
            message: "Order found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log("Error at getOrderById in order/order => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

/**
 * This controller assigns delivery boy to a particular order
 * @access public , role["LOCATION"]
 * @url = PUT   /api/v1/order/:orderId/employee/:employeeId
 */
module.exports.assignOrder = async (request, response, next) => {
    try {
        const { orderId, employeeId } = request.params;

        const updatedOrder = await OrderModal.findOneAndUpdate(
            { _id: orderId },
            { $set: { deliveryBoyId: employeeId } },
            { new: true }
        );

        if (!updatedOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to update order!",
                data: null,
            });
        }
        const orderUrgency = updatedOrder.urgency;

        if (orderUrgency === "URGENT") {
            //send notification to deliveryBoy if urgent order

            const deliveryBoyUrgentOrderNotification = new NotificationMessage(
                "Urgent order",
                `You've received an urgent order !`
            );

            const deliveryBoy = await DeliveryBoyModel.findOne({
                _id: employeeId,
            }).select("firebaseToken");

            //add notitfication for user
            await NotificationModel.create({
                title: deliveryBoyUrgentOrderNotification.title,
                body: deliveryBoyUrgentOrderNotification.body,
                notificationType: notificationType.EMPLOYEE,
                identifier: deliveryBoy._id,
            });

            await sendNotificationToMultiple(
                deliveryBoy.firebaseToken,
                deliveryBoyUrgentOrderNotification
            );
        }

        return response.status(200).json({
            success: true,
            message: "Order updated successfully!",
            data: updatedOrder,
        });
    } catch (error) {
        console.log("Error at assignOrder in order/order => Error : ", error);
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to assign order!",
            data: error,
        });
    }
};

/**
 * This controller allows location and employee to update the order payment and delivery status, when delivered ( after COD)
 * @access public   role["LOCATION","EMPLOYEE"]
 * @url  PUT  api/v1/order/:orderId/delivered
 */
module.exports.updateOrderStatusDelivered = async (request, response, next) => {
    try {
        const { orderId } = request.params;
        const { emptyCans, cashCollected } = request.body;

        // finding order
        const order = await OrderModal.findOne({ _id: orderId });

        const completedUserOrders = await completedOrders(order.userId);

        //checking if order is cancelled

        if (order.status === "CANCELLED") {
            return response.status(500).json({
                success: false,
                message: "This Order Has Been Cancelled!",
                data: null,
            });
        }

        // creating review for order
        const createdReview = await ReviewModel.create({
            userId: order.userId,
            supplierId: order.supplierId,
            locationId: order.locationId,
            deliveryBoyId: order.deliveryBoyId ? order.deliveryBoyId : null,
            orderId: order._id,
        });

        const userId = order.userId;
        const user = await UserModel.findOne({ _id: userId }).select(
            "firebaseToken emptyCans wallet"
        );

        // updating user wallet
        user.wallet += cashCollected;

        // updating user emptyCans
        if (user.emptyCans < 0) {
            user.emptyCans = 0;
        } else {
            user.emptyCans = Number(
                user.emptyCans + order.cansForThisOrder - emptyCans
            );

            if (user.emptyCans < 0) {
                user.emptyCans = 0;
            }
        }

        // updating order Collection
        order.status = "DELIVERED";
        order.paymentStatus = "COMPLETED";
        order.cansReturned = emptyCans;
        order.cashReceived = cashCollected;
        order.deliveryTime = new Date().toISOString();
        order.reviewId = createdReview._id;

        // saving updated order and user collection
        await order.save();
        await user.save();

        //send notification to user for order status
        const userOrderStatusNotification = new NotificationMessage(
            "Order status",
            "Your Order was delivered successfully "
        );

        await NotificationModel.create({
            title: userOrderStatusNotification.title,
            body: userOrderStatusNotification.body,
            notificationType: notificationType.USER,
            identifier: user._id,
        });

        await sendNotificationToMultiple(
            user.firebaseToken,
            userOrderStatusNotification
        );

        const userReviews = await ReviewModel.count({
            userId: user._id,
        });
        //save pop-up notification
        if (
            !completedUserOrders ||
            (completedUserOrders == 3 && userReviews == 0)
        ) {
            await addPopUp(
                "Rate us",
                "Enjoying YkNeer ? Please take a moment to rate us ",
                "USER",
                user._id,
                "RATING"
            );
        }

        return response.status(200).json({
            success: true,
            message: "Order status updated successfully!",
            data: null,
        });
    } catch (error) {
        console.log(
            "Server Error at updateOrderStatus in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to update Order status!",
            data: error,
        });
    }
};

/**
 * This controller lets user and location owner to delete the order
 * @access  public  role["USER","LOCATION"]
 * @url   DELETE  /api/v1/order/:orderId
 */
module.exports.deleteOrder = async (request, response, next) => {
    try {
        const { orderId } = request.params;

        const orderDeleted = await OrderModal.findOneAndUpdate(
            {
                _id: orderId,
            },
            {
                $set: {
                    isDeleted: true,
                },
            }
        );

        if (!orderDeleted) {
            return response.status(500).json({
                success: false,
                message: "Failed to delete order or order does not exists!",
                data: null,
            });
        }

        return response.status(200).json({
            success: true,
            message: "Order Deleted SuccessFully!",
            data: null,
        });
    } catch (error) {
        console.log(
            "Server Error at deleteOrder in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to delete Order!",
            data: error,
        });
    }
};

/**
 *  This controller gets the list of orders for a particular user
 * @access  public  role["USER","EMPLOYEE","LOCATION"]
 * @url  GET   /api/v1/order/user/:userId
 */
module.exports.getOrderByUserId = async (request, response, next) => {
    try {
        const { userId } = request.params;

        // setting default order index to be fetched
        const page = request.query.page ? parseInt(request.query.page) : 1;
        const limit = request.query.limit ? parseInt(request.query.limit) : 15;

        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;

        // fetching orders and returning it
        const fetchedOrder = await OrderModal.find({
            userId: userId,
            isDeleted: false,
        })
            .limit(limit)
            .skip(startIndex)
            .sort({ createdAt: -1 })
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone");

        if (!fetchedOrder) {
            return response.status(500).json({
                success: false,
                message: "Failed to get orders or userId does not exists!",
                data: null,
            });
        }
        return response.status(200).json({
            success: true,
            message: "Users Orders found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at getOrderByUserId in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

/**
 * This controller gets a list of order for a particular location
 * @access  public  role["EMPLOYEE","LOCATION"]
 * @url  GET  /api/v1/order/location/:locationId
 */
module.exports.getOrderByLocationId = async (request, response, next) => {
    try {
        const { locationId } = request.params;
        // setting default order index to be fetched
        const page = request.query.page ? parseInt(request.query.page) : 1;
        const limit = request.query.limit ? parseInt(request.query.limit) : 15;

        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        // fetching order and returning it

        const fetchedOrder = await OrderModal.find({
            locationId: locationId,

            isDeleted: false,
        })
            .limit(limit)
            .skip(startIndex)
            .sort({ createdAt: -1 })
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone");

        if (!fetchedOrder) {
            return response.status(500).json({
                success: false,
                message: "Failed to find order or LocationId does not exists!",
                data: null,
            });
        }

        return response.status(200).json({
            success: true,
            message: "Orders found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at getOrderByLocationId in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

/**
 * This controller gives filtered data based on parameters
 * @access public role['LOCATION']
 * @url  GET   /api/v1/order/filter
 */
module.exports.filterOrdersForLocation = async (request, response, next) => {
    try {
        const { locationId } = request.params;

        const { startDate, page, limit } = request.query;

        if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
            return response.status(200).json({
                success: false,
                message: "Please enter a valid date or valid format!",
                data: null,
            });
        }

        pageNumber = page ? page : 1;
        itemsPerPage = limit ? limit : 15;
        const skipItems = (pageNumber - 1) * itemsPerPage;
        const endDateTime = new Date(startDate).getTime() + 24 * 60 * 60 * 1000;
        const endDate = moment(endDateTime).format("YYYY-MM-DD");

        // converting startDate and endDate of format 'YYYY-MM-DD' into ISO format
        // but setting UTC timezone to get the data in IST Timezone only
        const startUTCDate = moment(startDate).utcOffset("+05:30").toISOString();
        const endUTCDate = moment(endDate).utcOffset("+05:30").toISOString();

        const createdAt = { $gte: startUTCDate, $lt: endUTCDate };

        request.query["locationId"] = locationId;
        request.query["isDeleted"] = false;
        request.query["createdAt"] = createdAt;
        delete request.query.startDate;

        const fetchedOrder = await OrderModal.find(request.query)
            .sort({
                createdAt: -1,
            })
            .skip(skipItems)
            .limit(itemsPerPage)
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone");

        return response.status(200).json({
            success: true,
            message: "Here's Your Queried Data",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at filterOrdersForLocation in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to filter order for location!",
            data: error,
        });
    }
};

/**
 * This controller gives orders based on userId and locationId
 * @access public role['LOCATION']
 * @url  GET   /api/v1/order/getCustomerOrders/:locationId/user/:userId
 */

module.exports.getCustomersOrders = async (request, response, next) => {
    // console.log(request.params);
    try {
        const { locationId, userId } = request.params;

        const { date } = request.body;

        if (!moment(date, "YYYY-MM-DD", true).isValid()) {
            return response.status(200).json({
                success: false,
                message: "Please enter a valid date or valid format!",
                data: null,
            });
        }

        // converting startDate and endDate to IST for filtering
        const ISOStartDate = new Date(date);
        const ISOEndDate = new Date(ISOStartDate.getTime() + 24 * 60 * 60 * 1000);
        const endDate = moment(ISOEndDate).format("YYYY-MM-DD");
        const startUTCDate = moment(date).utcOffset("+05:30").toISOString();
        const endUTCDate = moment(endDate).utcOffset("+05:30").toISOString();
        const createdAt = { $gte: startUTCDate, $lt: endUTCDate };

        // fetching orders and returning it
        const fetchedOrder = await OrderModal.find({
            $and: [
                { userId: userId },
                { locationId: locationId },
                { createdAt: createdAt },
                { isDeleted: false },
            ],
        })
            .sort({ createdAt: -1 })
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone");

        if (!fetchedOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to get orders or userId does not exists!",
                data: null,
            });
        }
        return response.status(200).json({
            success: true,
            message: "Users Orders found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at getCustomersOrders in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

/**
 * This controller gives orders based on deliveryBoyId
 * @access public role['LOCATION' , 'DELIVERY BOY']
 * @url  GET   /api/v1/order/getAllOrdersByDeliveryBoyId/:deliveryBoyId
 */
module.exports.getAllOrdersByDeliveryBoyId = async (
    request,
    response,
    next
) => {
    try {
        const { employeeId } = request.params;
        const { date } = request.body;

        if (!moment(date, "YYYY-MM-DD", true).isValid()) {
            return response.status(200).json({
                success: false,
                message: "Please enter a valid date or valid format!",
                data: null,
            });
        }
        // converting startDate and endDate to IST for filtering
        const ISOStartDate = new Date(date);
        const ISOEndDate = new Date(ISOStartDate.getTime() + 24 * 60 * 60 * 1000);
        const endDate = moment(ISOEndDate).format("YYYY-MM-DD");
        const startUTCDate = moment(date).utcOffset("+05:30").toISOString();
        const endUTCDate = moment(endDate).utcOffset("+05:30").toISOString();
        const createdAt = { $gte: startUTCDate, $lt: endUTCDate };
        // console.log(createdAt);
        // fetching orders and returning it
        const fetchedOrder = await OrderModal.find({
            $and: [
                { deliveryBoyId: employeeId },
                { createdAt: createdAt },
                { isDeleted: false },
            ],
        })
            .sort({ createdAt: -1 })
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("locationId", "address");

        if (!fetchedOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to get orders or userId does not exists!",
                data: null,
            });
        }
        return response.status(200).json({
            success: true,
            message: "Users Orders found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at getAllOrdersByDeliveryBoyId in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

module.exports.filterOrdersForDeliveryPartner = async (
    request,
    response,
    next
) => {
    try {
        const { employeeId } = request.params;
        let { startDate, itemsPerPage, pageNumber } = request.query;
        pageNumber = pageNumber ? pageNumber : 1;
        itemsPerPage = itemsPerPage ? itemsPerPage : 10;
        const skipItems = (pageNumber - 1) * itemsPerPage;

        if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
            return response.status(200).json({
                success: false,
                message: "Please enter a valid date or valid format!",
                data: null,
            });
        }

        const endDateTime = new Date(startDate).getTime() + 24 * 60 * 60 * 1000;
        const endDate = moment(endDateTime).format("YYYY-MM-DD");

        // converting startDate and endDate of format 'YYYY-MM-DD' into ISO format
        // but setting UTC timezone to get the data in IST Timezone only
        const startUTCDate = moment(startDate).utcOffset("+05:30").toISOString();
        const endUTCDate = moment(endDate).utcOffset("+05:30").toISOString();

        const createdAt = { $gte: startUTCDate, $lt: endUTCDate };

        request.query["deliveryBoyId"] = employeeId;
        request.query["isDeleted"] = false;
        request.query["createdAt"] = createdAt;
        delete request.query.startDate;
        const fetchedOrder = await OrderModal.find(request.query)
            .sort({
                createdAt: -1,
            })
            .skip(skipItems)
            .limit(itemsPerPage)
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone")
            .populate("locationId");

        return response.status(200).json({
            success: true,
            message: "Here's Your Queried Data",
            data: fetchedOrder,
        });

        // console.log(fetchedOrder);
    } catch (error) {
        console.log(
            "Server Error at filterOrdersByDeliveryPartner in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to filter location!",
            data: error,
        });
    }
};
module.exports.downloadOrderHistory = async (request, response) => {
    const { locationId } = request.params;
    let { PDF_OPTIONS: options } = config;

    try {
        const orders = await OrderModal.find({
            locationId: locationId,
        }).populate("products.productId");
        console.log(orders[0].products);
        if (!orders[0])
            return response.status(500).json({
                success: false,
                message: "No Orders found !",
                data: null,
            });

        const html = await ejs.renderFile(
            path.join(__dirname, "./templates/order-history-template.ejs"),
            { orders: orders }
        );

        pdf.create(html, options).toStream(async (err, stream) => {
            if (err) {
                return response.status(200).json({
                    success: false,
                    message: "Failed to generate order history",
                    data: err,
                });
            }
            const params = {
                Key: `order-history/${locationId}/${uuidv4()}.pdf`,
                Body: stream,
            };

            const pdfUrl = await uploadFileToS3(params);

            return response.status(200).json({
                success: true,
                message: "Order history",
                data: pdfUrl,
            });
        });
    } catch (error) {
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

module.exports.filterOrdersForCustomer = async (request, response, next) => {
    try {
        const { userId } = request.params;

        const { startDate, endDate } = request.query;
        let { itemsPerPage, pageNumber } = request.query;
        pageNumber = pageNumber ? pageNumber : 1;
        itemsPerPage = itemsPerPage ? itemsPerPage : 10;
        const skipItems = (pageNumber - 1) * itemsPerPage;

        /*  if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
          return response.status(200).json({
            success: false,
            message: "Please enter a valid date or valid format!",
            data: null,
          });
        }*/

        if (startDate) {
            const endDateTime =
                new Date(endDate ? endDate : startDate).getTime() + 24 * 60 * 60 * 1000;
            const FormattedEndDate = moment(endDateTime).format("YYYY-MM-DD");

            // converting startDate and endDate of format 'YYYY-MM-DD' into ISO format
            // but setting UTC timezone to get the data in IST Timezone only
            const startUTCDate = moment(startDate).utcOffset("+05:30").toISOString();
            const endUTCDate = moment(FormattedEndDate)
                .utcOffset("+05:30")
                .toISOString();

            const createdAt = { $gte: startUTCDate, $lt: endUTCDate };

            request.query["createdAt"] = createdAt;
        }
        request.query["userId"] = userId;
        request.query["isDeleted"] = false;
        delete request.query.startDate;

        const fetchedOrder = await OrderModal.find(request.query)
            .sort({
                createdAt: -1,
            })
            .skip(skipItems)
            .limit(itemsPerPage)
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone")
            .populate("reviewId");

        // console.log(fetchedOrder.length);
        return response.status(200).json({
            success: true,
            message: "Here's Your Queried Data",
            data: fetchedOrder,
        });

        // console.log(fetchedOrder);
    } catch (error) {
        console.log(
            "Server Error at filterOrders in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to filter location!",
            data: error,
        });
    }
};

/**
 * This controller gets all the orders of a particular user with pagination
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/order/user/:userId/all?pageNumber=1&itemsPerPage=15
 */
module.exports.AllOrdersForCustomer = async (request, response, next) => {
    try {
        const { userId } = request.params;
        let { itemsPerPage, pageNumber } = request.query;

        pageNumber = pageNumber ? pageNumber : 1;
        itemsPerPage = itemsPerPage ? itemsPerPage : 10;
        const skipItems = (pageNumber - 1) * itemsPerPage;

        const fetchedOrder = await OrderModal.find({ userId: userId })
            .sort({
                createdAt: -1,
            })
            .skip(skipItems)
            .limit(itemsPerPage)
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone")
            .populate("reviewId");

        return response.status(200).json({
            success: true,
            message: "Here's Your Queried Data",
            data: fetchedOrder,
        });

        // console.log(fetchedOrder);
    } catch (error) {
        console.log(
            "Server Error at filterOrders in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to filter location!",
            data: error,
        });
    }
};

/**
 * This controller allows location and employee to update the order  payment status
 * @access public   role["LOCATION","EMPLOYEE"]
 * @url  PUT  api/v1/order/:orderId/paid
 */
module.exports.markOrderAsPaid = async (request, response, next) => {
    try {
        const { orderId } = request.params;

        // finding and updating order status
        const updatedOrder = await OrderModal.findOneAndUpdate(
            { _id: orderId },
            {
                $set: {
                    paymentStatus: "COMPLETED",
                },
            },
            { new: true }
        );

        return response.status(200).json({
            success: true,
            message: "Order status updated successfully!",
            data: updatedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at updateOrderStatus in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to update Order status!",
            data: error,
        });
    }
};

/**
 * This controller allows location and employee to update the order payment status
 * @access public   role["LOCATION","EMPLOYEE"]
 * @url  PUT  api/v1/order/:orderId/cans-returned
 */
module.exports.updateCansReturned = async (request, response, next) => {
    try {
        const { orderId } = request.params;
        const { cansReturned } = request.body;

        // finding and updating cansReturned for specific order
        const updatedOrder = await OrderModal.findOneAndUpdate(
            { _id: orderId },
            {
                $set: {
                    cansReturned: cansReturned,
                },
            },
            { new: true }
        );

        if (!updatedOrder) {
            return response.status(200).json({
                success: false,
                message: "Failed to update order!",
                data: null,
            });
        }

        return response.status(200).json({
            success: true,
            message: "Order updated successfully!",
            data: updatedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at updateCansReturned in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to update Order!",
            data: error,
        });
    }
};

exports.downloadOrderInvoice = async (request, response) => {
    const { orderId } = request.params;
    let { PDF_OPTIONS: options } = config;

    try {
        const order = await OrderModal.findOne({
            _id: orderId,
        }).populate("products.productId");

        const { deliveryBoyId, supplierId, locationId } = order;

        //get deliveryboy by id
        const employee = await DeliveryBoyModel.findOne({
            _id: deliveryBoyId,
        }).select("name");

        //get supplier by id
        const supplier = await SupplierModel.findOne({
            _id: supplierId,
        }).select("name");

        //get location by id
        const location = await LocationModel.findOne({
            _id: locationId,
        }).select("name");

        const html = await ejs.renderFile(
            path.join(__dirname, "./templates/order-invoice-template.ejs"),
            {
                order: order,
                employee: employee,
                supplier: supplier,
                shop: location,
            }
        );

        pdf.create(html, options).toStream(async (err, stream) => {
            if (err) {
                return response.status(200).json({
                    success: false,
                    message: "Failed to generate order invoice",
                    data: null,
                });
            }
            const params = {
                Key: `order-invoice/${orderId}.pdf`,
                Body: stream,
            };

            const pdfUrl = await uploadFileToS3(params);

            return response.status(200).json({
                success: true,
                message: `Order Invoice ${orderId}`,
                data: pdfUrl,
            });
        });
    } catch (err) {
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to generate invoice",
            data: error,
        });
    }
};

/**
 * This controller gets all the orders of a particular user with pagination
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/order/user/:userId/all?pageNumber=1&itemsPerPage=15
 */
module.exports.AllOrdersForCustomer = async (request, response, next) => {
    try {
        const { userId } = request.params;
        let { itemsPerPage, pageNumber } = request.query;

        pageNumber = pageNumber ? pageNumber : 1;
        itemsPerPage = itemsPerPage ? itemsPerPage : 10;
        const skipItems = (pageNumber - 1) * itemsPerPage;

        const fetchedOrder = await OrderModal.find({ userId: userId })
            .sort({
                createdAt: -1,
            })
            .skip(skipItems)
            .limit(itemsPerPage)
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone")
            .populate("reviewId");

        return response.status(200).json({
            success: true,
            message: "Here's Your Queried Data",
            data: fetchedOrder,
        });

        // console.log(fetchedOrder);
    } catch (error) {
        console.log(
            "Server Error at filterOrders in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to filter location!",
            data: error,
        });
    }
};
///qwerty - pending order list
///@url       GET     api/v1/orders/pendingOrders/:locationId
module.exports.pendingOrders = async (request, response, next) => {
    try {
        const { locationId } = request.params;
        // setting default order index to be fetched
        const page = request.query.page ? parseInt(request.query.page) : 1;
        const limit = request.query.limit ? parseInt(request.query.limit) : 15;

        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        // fetching order and returning it

        const fetchedOrder = await OrderModal.find({
            locationId: locationId,
            isDeleted: false,

        })
            .limit(limit)
            .skip(startIndex)
            .sort({ createdAt: -1 })
            .populate("userId", "name phone")
            .populate("products.productId")
            .populate("deliveryBoyId", "name phone");

        if (!fetchedOrder) {
            return response.status(500).json({
                success: false,
                message: "Failed to find order or LocationId does not exists!",
                data: null,
            });
        }

        return response.status(200).json({
            success: true,
            message: "Orders found successfully!",
            data: fetchedOrder,
        });
    } catch (error) {
        console.log(
            "Server Error at getOrderByLocationId in order/order => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get Order!",
            data: error,
        });
    }
};

