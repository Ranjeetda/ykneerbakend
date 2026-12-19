const { v4: uuidv4 } = require("uuid");
const OrderModal = require("../../models/order");
const TempOrderModel = require("../../models/order-temp");
const PaymentMethodsModel = require("../../models/payment-methods");
const ReferralModel = require("../../models/referral");
const UserModel = require("../../models/user");
const ProductModel = require("../../models/product");
const DeliveryBoyModel = require("../../models/deliveryBoy");
const SupplierModel = require("../../models/supplier");
const ReviewModel = require("../../models/review");
const LocationModel = require("../../models/location");
const CartModel = require("../../models/cart");
const CouponModel = require("../../models/coupon");
const moment = require("moment");
const geolib = require("geolib");
const NotificationModel = require("../../models/notification");
const TransactionHistory = require("../../models/transaction-history");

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
  referralBonus,
} = require("../../configs/config");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const { completedOrders } = require("../../services/order/order");
const { addPopUp } = require("../../services/pop-up/pop-up");
const { default: mongoose } = require("mongoose");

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

    let forSecurityMoney = await LocationModel.findOne({
      supplierId: supplierId,
    });
    let securityMoney = 0;
    if (forSecurityMoney && forSecurityMoney.securityDepositAmount) {
      securityMoney = forSecurityMoney.securityDepositAmount;
    } else {
      securityMoney = 0;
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
    });
  }
};

////////

// const timesNow = moment().utcOffset("+05:30").format("HH:mm")
// const timeDiff = timeslotEnd - timesNow;
function subtractTime(start, end) {
  const startMinutes =
    parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
  const endMinutes =
    parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
  const difference = endMinutes - startMinutes;
  const hours = Math.floor(difference / 60);
  const minutes = difference % 60;
  return `${hours}:${minutes < 10 ? "0" : ""}${minutes}`;
}

// let timeDiff = subtractTime(timeslotEnd, timesNow)
//   if (timeDiff < 1) {
//     console.log("lesss than a hour");
//   }

/**
 * This controller helps in create new order
 * @access    public
 * @url       POST   /api/v1/order
 */
module.exports.addOrder = async (request, response, next) => {
  try {
    var {
      userId,
      locationId,
      supplierId,
      products,
      slot,
      paymentStatus,
      paymentType,
      urgency,
      instraction,
      atDoor,
      latitude,
      longitude,
      timeslotStart,
      currency,
      couponId,
      timeslotEnd,
      deliveryAddress,
      orderDate,
      discountAmount,
      fastDeliveryCharges,
      floorCharges,
      deliveryFloor,
      orderItems,
    } = request.body;

    // Genarate random orderId by timesStamp and random 2 letters -> 1678546282737SB
    const randomLetters1 = String.fromCharCode(
      Math.floor(Math.random() * 26) + 65
    );
    const randomLetters2 = String.fromCharCode(
      Math.floor(Math.random() * 25) + 66
    );
    const orderId =
      `${new Date().getTime()}${randomLetters1}${randomLetters2}`.toUpperCase();

    /**
     * checking the orderDate and if the order is for some other day than today then
     * assigning that date to createdAt field
     */
    const todayDate = moment().utcOffset("+05:30").format("YYYY-MM-DD");
    let createdAt;

    if (moment(orderDate).isSame(todayDate)) {
      createdAt = moment().toISOString();
      // allowing only urgent order to be placed in the last hour
      if (urgency !== "URGENT") {
        const timesNow = moment().utcOffset("+05:30").format("HH:mm");
        const timeDifference = moment(timeslotEnd, "HH:mm").diff(
          timesNow,
          "minutes"
        );

        if (timeDifference < 180 && timeDifference >= 0) {
          console.log("less than three hour");
          return response.status(200).json({
            success: false,
            message:
              "Only Fast Delivery orders in the last three hour or choose the next time slot. Thank you.",
            data: "APPLY FAST DELIVERY",
          });
        }
      }
    } else {
      createdAt = moment(orderDate)
        .utcOffset("+05:30")
        .set({
          hour: parseInt(timeslotStart.split(":")[0]),
          minute: parseInt(timeslotStart.split(":")[1]),
          second: 0,
          millisecond: 0,
        })
        .toISOString();
    }

    const location = await LocationModel.findOne({ _id: locationId }).select(
      "firebaseToken"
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
      const remainingQuantity = product.quantityAvailable;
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
              quantityAvailable: remainingQuantity - products[i].productQty,
            },
          }
        );
        if (
          remainingQuantity - products[i].productQty <=
          Math.floor(threshold)
        ) {
          // send notification to the supplier
          const supplierThresholdNotification = new NotificationMessage(
            `Alert! ${product.brandName} ${product.type} stock is very less`,
            "Pls check the empty cans and send those to the plant for refilling"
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
      itemObject["totalPrice"] = product.unitPrice * products[i].productQty + itemObject["floorCharges"];
      paymentAmount = paymentAmount + itemObject["totalPrice"];
      itemArray.push(itemObject);
    }

    const user = await UserModel.findOne({ _id: userId }).select(
      "firebaseToken wallet emptyCans cart securityMoneyApplicable secureProducts securityMoneyPaid"
    );

    // calculating fast delivery charges
    let finalPaymentAmount = paymentAmount;
    if (urgency === "URGENT") {
      if (
        typeof fastDeliveryCharges == "undefined" ||
        fastDeliveryCharges == null
      ) {
        fastDeliveryCharges = 5;
      }
      finalPaymentAmount += fastDeliveryCharges;
    } else {
      if (
        typeof fastDeliveryCharges == "undefined" ||
        fastDeliveryCharges == null
      ) {
        fastDeliveryCharges = 0;
      }
      finalPaymentAmount += fastDeliveryCharges;
    }
    if (typeof floorCharges == "undefined" || floorCharges == null) {
      floorCharges = 0;
    }
    finalPaymentAmount += floorCharges;

    if (typeof discountAmount == "undefined" || discountAmount == null) {
      discountAmount = 0;
    }

    // user's wallet handling if COD
    // if users first order
    const fetchedCart = await CartModel.findOne({ _id: user.cart });
    let isFirst = fetchedCart.isFirstOrder;

    //SecurityMoney Logics
    let securityMoney = 0;
    if (!user.securityMoneyApplicable) {
      user.securityMoneyPaid = 0;
      user.secureProducts = [];
    } else {
      if (isFirst === false) {
        const existingSecurityMoney = user.securityMoneyPaid;

        for (const item of orderItems) {
          let productId = Object.keys(item)[0];
          let numOfCans = Object.values(item)[0];
          let foundItems = false;

          for (const secureProduct of user.secureProducts) {
            if (
              secureProduct.product &&
              secureProduct.product._id &&
              secureProduct.product._id.toString() === productId
            ) {
              foundItems = true;

              if (secureProduct.numOfCans < numOfCans) {
                // const product = await ProductModel.findById(productId);
                const product = await ProductModel.findOne({
                  _id: productId,
                  locationId,
                });
                const difference = numOfCans - secureProduct.numOfCans;
                const amount = difference * product.securityMoney;
                user.securityMoneyPaid += amount;
                secureProduct.numOfCans = numOfCans;
                secureProduct.amount = numOfCans * product.securityMoney;
                securityMoney += amount;
                secureProduct.numOfCans = numOfCans;
              }
              break;
            }
          }

          if (!foundItems) {
            // const product = await ProductModel.findById(productId);
            const product = await ProductModel.findOne({
              _id: productId,
              locationId,
            });
            const amount = numOfCans * product.securityMoney;
            user.securityMoneyPaid += amount;

            securityMoney += amount;
            user.secureProducts.push({
              product: {
                _id: productId,
              },
              numOfCans,
              amount,
            });
          }
        }

        // Calculate the remaining security money after deducting the paid amount
        const remainingSecurityMoney =
          user.securityMoneyPaid - existingSecurityMoney;
        user.securityMoneyPaid =
          remainingSecurityMoney > 0 ? remainingSecurityMoney : 0;
        // user.secureProducts = [];
      } else {
        // Calculate the security money for the first order
        for (const item of orderItems) {
          let productId = Object.keys(item)[0];
          let numOfCans = Object.values(item)[0];
          const product = await ProductModel.findOne({
            _id: productId,
            locationId,
          });
          const amount = numOfCans * product.securityMoney;
          securityMoney += amount;
          if (amount === 0) {
            break;
          } else {
            user.secureProducts.push({
              product: {
                _id: productId,
              },
              numOfCans: numOfCans,
              amount: amount,
            });
          }
        }
        // user.securityMoneyPaid += securityMoney;
      }
      let secureProductAmountSum = 0;

      for (const secureProduct of user.secureProducts) {
        secureProductAmountSum += secureProduct.amount;
      }
      user.securityMoneyPaid = secureProductAmountSum;
    }

    // await user.save();

    // Calculate the payment amount
    finalPaymentAmount = finalPaymentAmount + securityMoney;

    finalPaymentAmount = finalPaymentAmount - discountAmount;
    let walletMoneyUsed = 0;
    let userWalletMoney = user.wallet;

    if (paymentType === "COD") {
      let prevFinalPayment = finalPaymentAmount;
      // wallet will only get updated after the delivery
      if (prevFinalPayment <= userWalletMoney) {
        finalPaymentAmount = 0;
        userWalletMoney = userWalletMoney - prevFinalPayment;
        walletMoneyUsed = prevFinalPayment;
      } else {
        if (userWalletMoney != 0) {
          finalPaymentAmount -= userWalletMoney;
          walletMoneyUsed = userWalletMoney;
          userWalletMoney -= walletMoneyUsed;
        }
      }
    }

    if (paymentType === "UPI") {
      let prevFinalPayment = finalPaymentAmount;
      // wallet will only get updated after the delivery
      if (prevFinalPayment <= userWalletMoney) {
        finalPaymentAmount = 0;
        userWalletMoney = userWalletMoney - prevFinalPayment;
        walletMoneyUsed = prevFinalPayment;
      } else {
        if (userWalletMoney != 0) {
          finalPaymentAmount -= userWalletMoney;
          walletMoneyUsed = userWalletMoney;
          userWalletMoney -= walletMoneyUsed;
        }
      }
    }

    const orderDateAndTime = moment().tz("Asia/Kolkata").toDate();

    // ////for out of stock/////
    // return response.status(200).json({
    //   success: false,
    //   message: "Out of Stock! Sorry for the inconvenience",
    //   data: null,
    // });
    /////

    if (paymentType === "COD") {
      // creating and saving order in database
      const createdOrder = await OrderModal.create({
        userId,
        locationId,
        supplierId,
        products: itemArray,
        orderId,
        orderDateAndTime: orderDateAndTime,
        totalProductQuantity: totalProductQuantity,
        fastDeliveryCharges,
        floorCharges,
        deliveryFloor,
        isFirst: isFirst,
        walletMoneyUsed: walletMoneyUsed,
        cansForThisOrder: totalCans,
        paymentAmount,
        finalPaymentAmount,
        discountAmount: discountAmount,
        paymentStatus: finalPaymentAmount === 0 ? "COMPLETED" : paymentStatus,
        paymentType,
        urgency,
        instraction,
        atDoor,
        deliveryAddress,
        latitude,
        longitude,
        slot,
        currency,
        timeslotStart,
        timeslotEnd,
        orderAmount:
          paymentAmount + fastDeliveryCharges + floorCharges - discountAmount,
        createdAt: createdAt,
        securityMoney,
        secureProducts: user.secureProducts,
      });

      // payemtAmount: Contains order amount without any charges
      // orderAmount: Contains order amount with charges
      // finalPaymentAmount: Contains amount which user has to pay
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

      await UserModel.findOneAndUpdate(
        { _id: user._id },
        {
          $set: {
            wallet: userWalletMoney,
          },
        }
      );

      // await user.save();

      if (walletMoneyUsed > 0) {
        const payment = new TransactionHistory({
          amount: walletMoneyUsed,
          description: `Payment for order #${createdOrder.orderId}`,
          transactionAction: "DEBIT",
          type: "WALLET",
          userId: userId,
          locationId: locationId,
          link: `orderId:${createdOrder._id}`,
        });

        await payment.save();
      }

      //NOTIFICATION
      //send notification to user
      const userOrderPlacedNotification = new NotificationMessage(
        "Order placed successfully !",
        "HOORAY! Order is placed successfully"
      );

      if (typeof couponId != "undefined" && couponId != null) {
        await UserModel.findByIdAndUpdate(userId, { usedCouponCode: true });
        await CouponModel.findByIdAndUpdate(couponId, { isUsed: true });
      }

      //add notitfication for user
      if (paymentStatus !== "FAILED") {
        await NotificationModel.create({
          title: userOrderPlacedNotification.title,
          body: userOrderPlacedNotification.body,
          icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/checkout.png",
          notificationType: notificationType.USER,
          identifier: user._id,
          link: `orderId:${createdOrder._id}`,
        });
        await sendNotificationToMultiple(
          user.firebaseToken,
          userOrderPlacedNotification,
          "",
          `orderId:${createdOrder._id}`
        );

        //send supplier notification
        if (urgency !== "URGENT") {
          let supplierOrderPlacedNotification;

          if (moment(orderDate).isSame(todayDate)) {
            if (createdOrder.isFirst === true) {
              supplierOrderPlacedNotification = new NotificationMessage(
                `${deliveryAddress.name} placed First order`,
                `You've received an order from ${deliveryAddress.street}`
              );
            } else {
              supplierOrderPlacedNotification = new NotificationMessage(
                `${deliveryAddress.name} placed a New order`,
                `You've received an order from ${deliveryAddress.street}`
              );
            }
          } else {
            const date = moment(createdAt)
              .utcOffset("+05:30")
              .format("Do MMMM");

            if (createdOrder.isFirst === true) {
              supplierOrderPlacedNotification = new NotificationMessage(
                `${deliveryAddress.name} Placed First order`,
                `You've received an order for ${date} from ${deliveryAddress.street}`
              );
            } else {
              supplierOrderPlacedNotification = new NotificationMessage(
                `${deliveryAddress.name} Placed a New order`,
                `You've received an order for ${date} from ${deliveryAddress.street}`
              );
            }
          }

          await NotificationModel.create({
            title: supplierOrderPlacedNotification.title,
            body: supplierOrderPlacedNotification.body,
            notificationType: notificationType.LOCATION,
            identifier: location._id,
            link: `orderId:${createdOrder._id}`,
          });
          await sendNotificationToMultiple(
            location.firebaseToken,
            supplierOrderPlacedNotification,
            "order",
            `orderId:${createdOrder._id}`
          );
        }
        //supplier urgent order notification
        if (urgency === "URGENT") {
          let supplierUrgentOrderNotification;
          if (createdOrder.isFirst === true) {
            //send notification to supplier if urgent order and urgent order
            supplierUrgentOrderNotification = new NotificationMessage(
              `${deliveryAddress.name} placed an Urgent First order`,
              `You've received an urgent order from ${deliveryAddress.street}`
            );
          } else {
            //send notification to supplier if urgent order
            supplierUrgentOrderNotification = new NotificationMessage(
              `${deliveryAddress.name} Placed a Urgent order`,
              `You've received an urgent order from ${deliveryAddress.street}`
            );
          }

          //add notitfication for supplier
          await NotificationModel.create({
            title: supplierUrgentOrderNotification.title,
            body: supplierUrgentOrderNotification.body,
            notificationType: notificationType.LOCATION,
            identifier: location._id,
            link: `orderId:${createdOrder._id}`,
          });
          //send push notification to supplier
          await sendNotificationToMultiple(
            location.firebaseToken,
            supplierUrgentOrderNotification,
            "urgentOrder",
            `orderId:${createdOrder._id}`
          );
        }
      }

      return response.status(200).json({
        success: true,
        message: "Order created successfully!",
        data: createdOrder,
      });
    } else {
      const createdTempOrder = await TempOrderModel.create({
        userId,
        locationId,
        supplierId,
        products: itemArray,
        orderId,
        orderDateAndTime: orderDateAndTime,
        totalProductQuantity: totalProductQuantity,
        fastDeliveryCharges,
        floorCharges,
        deliveryFloor,
        isFirst: isFirst,
        walletMoneyUsed: walletMoneyUsed,
        cansForThisOrder: totalCans,
        paymentAmount,
        finalPaymentAmount,
        discountAmount: discountAmount,
        paymentStatus: finalPaymentAmount === 0 ? "COMPLETED" : paymentStatus,
        paymentType,
        urgency,
        instraction,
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
        securityMoney,
        secureProducts: user.secureProducts,
      });

      if (!createdTempOrder) {
        return response.status(200).json({
          success: false,
          message: "Failed to create order!",
          data: null,
        });
      }

      return response.status(200).json({
        success: true,
        message: "Order created successfully!",
        data: createdTempOrder.orderId,
      });
    }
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
 * This controller helps in create new order from temp order after UPI payment successful
 * @access    public
 * @url       POST   /api/v1/order/Confirm-order
 */
module.exports.tempToConfirmOrder = async (request, response, next) => {
  try {
    const { orderId } = request.params;

    const tempOrder = await TempOrderModel.findOne({ orderId: orderId });

    const user = await UserModel.findOne({ _id: tempOrder.userId }).select(
      "firebaseToken wallet emptyCans cart"
    );

    const location = await LocationModel.findOne({
      _id: tempOrder.locationId,
    }).select("firebaseToken");

    // const user = await UserModel.findOne({ _id: tempOrder.userId });

    if (!tempOrder) {
      return response.status(200).json({
        success: false,
        message: "Failed to find temp order!",
        data: null,
      });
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
    });

    if (!createOrder) {
      return response.status(200).json({
        success: false,
        message: "Failed to create order!",
        data: null,
      });
    }

    //delete temp order
    await TempOrderModel.deleteOne({ orderId: orderId });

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

    //     if(typeof couponId != "undefined" && couponId != null){
    //       await UserModel.findByIdAndUpdate(userId, { usedCouponCode: true });
    //       await CouponModel.findByIdAndUpdate(couponId, { isUsed: true });
    //     }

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

    return response.status(200).json({
      success: true,
      message: "Order created successfully!",
      data: createOrder,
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
    const { reason, comments, cancelledBy } = request.body;

    const updatedOrder = await OrderModal.findOne({ _id: orderId });

    const isAssigned = updatedOrder.status === "ASSIGNED";

    const user = await UserModel.findById({ _id: updatedOrder.userId }).select(
      "cart"
    );

    if (updatedOrder.isFirst === true) {
      await CartModel.findOneAndUpdate(
        { _id: user.cart },
        {
          $set: {
            isFirstOrder: true,
          },
        }
      );
    }

    if (updatedOrder.status === "DELIVERED") {
      return response.status(400).json({
        success: false,
        message: "Cannot cancel this order as it has already been delivered!",
        data: null,
      });
    }

    updatedOrder.status = "CANCELLED";
    if (cancelledBy === "CUSTOMER") {
      updatedOrder.cancellationReason = `Order Cancelled by Customer`;
      updatedOrder.cancellationComments = ``;
      updatedOrder.cancelledBy = "CUSTOMER";
    } else {
      updatedOrder.cancellationReason = reason;
      updatedOrder.cancellationComments = comments;
      updatedOrder.cancelledBy = "SUPPLIER";
    }

    await updatedOrder.save();

    if (!updatedOrder) {
      return response.status(404).json({
        success: false,
        message: "Failed to find order or orderId does not exist!",
        data: null,
      });
    }

    let creditAmount = 0;
    if (updatedOrder.walletMoneyUsed != 0) {
      creditAmount = updatedOrder.walletMoneyUsed;
    }

    if (creditAmount > 0) {
      const payment = new TransactionHistory({
        amount: creditAmount,
        description: `Payment for order #${updatedOrder.orderId}`,
        transactionAction: "CREDIT",
        type: "WALLET",
        userId: updatedOrder.userId,
        locationId: updatedOrder.locationId,
        link: `orderId:${updatedOrder._id}`,
      });

      await payment.save();
    } else if (creditAmount < 0) {
      const payment = new TransactionHistory({
        amount: creditAmount,
        description: `Payment for order #${updatedOrder.orderId}`,
        transactionAction: "UPDATED",
        type: "WALLET",
        userId: updatedOrder.userId,
        locationId: updatedOrder.locationId,
        link: `orderId:${updatedOrder._id}`,
      });

      await payment.save();
    }

    const location = await LocationModel.findOne({
      _id: updatedOrder.locationId,
    }).select("firebaseToken");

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
        message: "Failed to find user or user does not exist!",
        data: null,
      });
    }

    if (cancelledBy === "CUSTOMER") {
      const userOrderCancelledNotification = new NotificationMessage(
        "Order cancelled",
        "Your Order was Cancelled successfully"
      );
      const locationCancelledNotification = new NotificationMessage(
        `${updatedOrder.deliveryAddress.name} has cancelled their order`,
        `Order from ${updatedOrder.deliveryAddress.street} was cancelled`
      );
      await NotificationModel.create({
        title: locationCancelledNotification.title,
        body: locationCancelledNotification.body,
        icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/cancelOrder.png",
        notificationType: notificationType.LOCATION,
        identifier: updatedOrder.locationId,
        link: `orderId:${updatedOrder._id}`,
      });

      await sendNotificationToMultiple(
        location.firebaseToken,
        locationCancelledNotification,
        "",
        `orderId:${updatedOrder._id}`
      );

      await NotificationModel.create({
        title: userOrderCancelledNotification.title,
        body: userOrderCancelledNotification.body,
        icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/cancelOrder.png",
        notificationType: notificationType.USER,
        identifier: updatedUser._id,
        link: `orderId:${updatedOrder._id}`,
      });

      await sendNotificationToMultiple(
        updatedUser.firebaseToken,
        userOrderCancelledNotification,
        "",
        `orderId:${updatedOrder._id}`
      );
    } else {
      let cancellationReason = "";

      if (reason && reason !== "" && reason !== "Other") {
        cancellationReason = reason;
      } else if ((reason === "" || reason === "Other") && comments !== "") {
        cancellationReason = comments;
      } else if ((reason === "" || reason === "Other") && comments === "") {
        cancellationReason = "Your order was cancelled";
      }

      const userOrderCancelledNotification = new NotificationMessage(
        "Order cancelled",
        cancellationReason
      );

      await NotificationModel.create({
        title: userOrderCancelledNotification.title,
        body: userOrderCancelledNotification.body,
        icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/cancelOrder.png",
        notificationType: notificationType.USER,
        identifier: updatedUser._id,
        link: `orderId:${updatedOrder._id}`,
      });

      await sendNotificationToMultiple(
        updatedUser.firebaseToken,
        userOrderCancelledNotification,
        "",
        `orderId:${updatedOrder._id}`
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
 * @url = GET   /api/v1/order/:_id
 */
module.exports.getOrderById = async (request, response, next) => {
  try {
    const { orderId } = request.params;
    var query;
    if (mongoose.Types.ObjectId.isValid(orderId)) {
      query = {
        $or: [
          { _id: new mongoose.Types.ObjectId(orderId) },
          { orderId: orderId },
        ],
        isDeleted: false,
      };
    } else {
      query = {
        orderId: orderId,
        isDeleted: false,
      };
    }
    // finding order by orderId and returning it
    const fetchedOrder = await OrderModal.findOne(query)
      .populate("userId", "name phone wallet cans securityMoneyPaid")
      .populate("locationId", "name email phone address customerCare")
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
        link: `orderId:${updatedOrder._id}`,
      });

      await sendNotificationToMultiple(
        deliveryBoy.firebaseToken,
        deliveryBoyUrgentOrderNotification,
        "",
        `orderId:${updatedOrder._id}`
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
module.exports.updateOrderStatusDelivered = async (request, response) => {
  try {
    const { orderId } = request.params;
    const {
      paymentType,
      emptyCans,
      cashCollected,
      deliveryFloor,
      isLiftAvailable,
      finalPaymentAmount,
      floorCharges,
    } = request.body;
    const order = await OrderModal.findOne({ _id: orderId });
    const completedUserOrders = await completedOrders(order.userId);
    const createdReview = await ReviewModel.create({
      userId: order.userId,
      supplierId: order.supplierId,
      locationId: order.locationId,
      deliveryBoyId: order.deliveryBoyId ? order.deliveryBoyId : null,
      orderId: order._id,
    });

    //checking if order is cancelled
    if (order.status === "CANCELLED") {
      return response.status(404).json({
        success: false,
        message: "This Order Has Been Cancelled!",
        data: null,
      });
    }

    const userId = order.userId;
    const user = await UserModel.findOne({ _id: userId }).select(
      "firebaseToken emptyCans wallet coin secureProducts securityMoneyPaid referredBy"
    );

    const location = await LocationModel.findOne({
      _id: order.locationId,
    }).select("firebaseToken _id locationFirstOrderOffer");

    // updating user wallet
    user.wallet += cashCollected - finalPaymentAmount;
    user.secureProducts = order.secureProducts;
    user.securityMoneyPaid += order.securityMoney;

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
    order.deliveryAddress.deliveryFloor = deliveryFloor;
    order.deliveryAddress.isLiftAvailable = isLiftAvailable;
    order.deliveryFloor = deliveryFloor;
    order.finalPaymentAmount = finalPaymentAmount;
    order.floorCharges = floorCharges;
    order.deliveryTime = new Date().toISOString();
    order.reviewId = createdReview._id;
    order.paymentType = paymentType;

    // add order amount to user wallet if delivery is successful and minimum 2 cans ordered
    if (order.status === "DELIVERED" && order.cansForThisOrder >= 2) {
      user.coin += order.paymentAmount;
    }

    // saving updated order and user collection
    await order.save();
    await user.save();

    // Check if locationFirstOrderOffer is true
    if (location.locationFirstOrderOffer && order.isFirst) {
      // Add 40 Rs to the user's wallet as cashback
      user.wallet += 40;

      // Create a new transaction history for the cashback
      const cashbackTransaction = new TransactionHistory({
        amount: 40,
        description: "Cashback for Your first order",
        transactionAction: "CREDIT",
        type: "WALLET",
        userId: userId,
        locationId: order.locationId,
        link: `orderId:${order._id}`,
      });

      await cashbackTransaction.save();

      // Save the updated user profile
      await user.save();

      // Send a notification to the user regarding the cashback
      const cashbackNotification = new NotificationMessage(
        "Cashback",
        "Congratulations! You received a cashback of Rs. 40 for your first order at this location."
      );

      await NotificationModel.create({
        title: cashbackNotification.title,
        body: cashbackNotification.body,
        icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/addMoneyToWallet.png",
        notificationType: notificationType.USER,
        identifier: user._id,
        link: `userId:${user._id}`,
      });

      // Send push notification to the user
      await sendNotificationToMultiple(
        user.firebaseToken,
        cashbackNotification,
        "",
        `userId:${user._id}`
      );
    }

    //check the user refferal and on successfull delivered credit referralBonus coins to each user
    if (order.isFirst && user.referredBy !== null && user.referredBy.userId) {
      const refUser = await UserModel.findOneAndUpdate(
        { _id: user.referredBy.userId },
        { $inc: { coin: referralBonus } },
        { new: true }
      );

      user.coin += referralBonus;

      await ReferralModel.findOneAndUpdate(
        { userId: refUser._id },
        { $inc: { referrals: 1 } },
        { new: true }
      );
      user.save();
    }

    // Update inStockQuantity for each delivered product
    for (const orderItem of order.products) {
      const productId = orderItem.productId;
      const deliveredQty = orderItem.productQty;

      const product = await ProductModel.findOneAndUpdate(
        { _id: productId },
        { $inc: { inStockQuantity: -deliveredQty } }
      );
    }

    if (cashCollected > 0) {
      const payment = new TransactionHistory({
        amount: cashCollected,
        description: `Payment for order #${order.orderId}`,
        transactionAction: "DEBIT",
        type: paymentType,
        userId: order.userId,
        locationId: order.locationId,
        link: `orderId:${order._id}`,
      });

      await payment.save();
    }
    if (cashCollected - finalPaymentAmount > 0) {
      const payment = new TransactionHistory({
        amount: cashCollected - finalPaymentAmount,
        description: `Payment for order #${order.orderId}`,
        transactionAction: "CREDIT",
        type: "WALLET",
        userId: order.userId,
        locationId: order.locationId,
        link: `orderId:${order._id}`,
      });

      await payment.save();
    }

    //send notification to user for order status
    const userOrderStatusNotification = new NotificationMessage(
      "Order status",
      "Your Order was delivered successfully "
    );

    await NotificationModel.create({
      title: userOrderStatusNotification.title,
      body: userOrderStatusNotification.body,
      icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/orderDelivered.png",
      notificationType: notificationType.USER,
      identifier: user._id,
      link: `orderId:${order._id}`,
    });

    //send push up notification to customer
    await sendNotificationToMultiple(
      user.firebaseToken,
      userOrderStatusNotification,
      "",
      `orderId:${order._id}`
    );

    //send notification to supplier for order status
    const locationDeliveredNotification = new NotificationMessage(
      `${order.deliveryAddress.name}'s Order Delivered`,
      `Order of ${order.deliveryAddress.name} was delivered successfully`
    );

    await NotificationModel.create({
      title: locationDeliveredNotification.title,
      body: locationDeliveredNotification.body,
      icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/orderDelivered.png",
      notificationType: notificationType.LOCATION,
      identifier: location._id,
      link: `orderId:${order._id}`,
    });

    //send push up notification to supplier
    await sendNotificationToMultiple(
      location.firebaseToken,
      locationDeliveredNotification,
      "",
      `orderId:${order._id}`
    );

    const userReviews = await ReviewModel.findOne({
      userId: userId,
    });

    if (
      !userReviews ||
      (userReviews.length === 0 &&
        completedUserOrders > 0 &&
        completedUserOrders % 3 === 0)
    ) {
      const userDeliveryFeedbackNotification = new NotificationMessage(
        "Rate us",
        "Enjoying YkNeer? Please take a moment to rate us "
      );

      await NotificationModel.create({
        title: userDeliveryFeedbackNotification.title,
        body: userDeliveryFeedbackNotification.body,
        icon: "https://waterdrop123.s3.ap-south-1.amazonaws.com/notificationIcons/deliveryFeedback.png",
        notificationType: notificationType.USER,
        identifier: user._id,
        link: `orderId:${order._id}`,
      });

      await sendNotificationToMultiple(
        user.firebaseToken,
        userDeliveryFeedbackNotification,
        "",
        `orderId:${order._id}`
      );
    }
    return response.status(200).json({
      success: true,
      message: "Order updated successfully!",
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
      data: error.message,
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
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
 * @url  POST   /api/v1/order/getCustomerOrders/:locationId/user/:userId
 */
module.exports.getCustomersOrders = async (request, response, next) => {
  try {
    const { locationId, userId } = request.params;
    const userIdObjectId = new mongoose.Types.ObjectId(userId);
    var { itemsPerPage, pageNumber } = request.query;
    const { date } = request.body;

    let totalAmount = 0;
    const allOrdersOfUser = await OrderModal.find({
      userId: userIdObjectId,
      locationId: locationId,
      paymentStatus: "COMPLETED",
      isDeleted: false,
    });

    for (const order of allOrdersOfUser) {
      if (order.paymentType === "UPI") {
        totalAmount += order.paymentAmount;
      } else {
        totalAmount += order.finalPaymentAmount;
      }
    }

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    var firstOrderDate = null;
    const firstOrder = await OrderModal.findOne({
      userId: userIdObjectId,
      locationId: locationId,
      isDeleted: false,
    })
      .sort({ createdAt: 1 })
      .limit(1);

    if (firstOrder) {
      firstOrderDate = firstOrder.createdAt;
    }

    var createdAt;
    if (date != "All") {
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
      createdAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    const customerOrdersCount = await OrderModal.find({
      $and: [
        { locationId: locationId },
        { userId: userIdObjectId },
        ...(date !== "All" ? [{ createdAt: createdAt }] : []),
        { isDeleted: false },
      ],
    }).count();

    // fetching orders and returning it
    const fetchedOrder = await OrderModal.find({
      $and: [
        { userId: userId },
        { locationId: locationId },
        ...(date !== "All" ? [{ createdAt: createdAt }] : []),
        { isDeleted: false },
      ],
    })
      .sort({ createdAt: -1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
      .populate("products.productId")
      .populate("deliveryBoyId", "name phone")
      .skip(skipItems)
      .limit(itemsPerPage);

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
      customerOrdersCount: customerOrdersCount,
      totalRevenue: totalAmount,
      firstOrderDate: firstOrderDate,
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
module.exports.getAllOrdersByDeliveryBoyId = async (request, response, next) => {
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

    // const html = await ejs.renderFile(
    //   path.join(__dirname, "./templates/order-history-template.ejs"),
    //   { orders: orders }
    // );



    const html = generateOrderHistoryTable(orders);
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
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
    let { itemsPerPage, pageNumber, orderStatus } = request.query;

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    const fetchedOrder = await OrderModal.find({
      userId: userId,
      status: orderStatus,
    })
      .sort({
        createdAt: -1,
      })
      .skip(skipItems)
      .limit(itemsPerPage)
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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


/**
 * This controller allows location and employee to update the order payment status
 * @access public   role["LOCATION","EMPLOYEE"]
 * @url  PUT  api/v1/order/:orderId/download-order-invoice
 */
exports.downloadOrderInvoice = async (request, response) => {
  const { orderId } = request.params;
  let { PDF_OPTIONS: options } = config;
  try {
    const order = await OrderModal.findOne({
      _id: orderId,
    }).populate("products.productId");
    if (!order) {
      return response.status(404).json({
        success: false,
        message: "Wrong orderId provided",
        data: null,
      });
    }
    const { supplierId, locationId } = order;
    //get location by id
    const location = await LocationModel.findOne({
      _id: locationId,
    });
    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Error in finding Location",
        data: null,
      });
    }
    const html = await ejs.renderFile(
      path.join(__dirname, "./templates/order-invoice-template.ejs"),
      {
        order: order,
        shop: location,
      }
    );
    pdf.create(html, options).toBuffer(async (err, stream) => {
      if (err) {
        console.error('Error generating PDF:', err);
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

  } catch (error) {
    console.log(error)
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
    let { itemsPerPage, pageNumber, orderStatus } = request.query;

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    if (typeof orderStatus == "undefined" || orderStatus == null) {
      orderStatus = "ALL";
    }

    //filter by orderStatus

    if (
      orderStatus == "RECEIVED" ||
      orderStatus == "ASSIGNED" ||
      orderStatus == "DELIVERED" ||
      orderStatus == "POSTPONED" ||
      orderStatus == "CANCELLED"
    ) {
      const fetchedOrder = await OrderModal.find({
        userId: userId,
        status: orderStatus,
      })
        .sort({
          createdAt: -1,
        })
        .skip(skipItems)
        .limit(itemsPerPage)
        .populate("userId", "name phone wallet cans securityMoneyPaid")
        .populate("products.productId")
        .populate("deliveryBoyId", "name phone")
        .populate("reviewId");

      return response.status(200).json({
        success: true,
        message: "Here's Your Queried Data",
        data: fetchedOrder,
      });
    } else {
      const fetchedOrder = await OrderModal.find({
        userId: userId,
      })
        .sort({
          createdAt: -1,
        })
        .skip(skipItems)
        .limit(itemsPerPage)
        .populate("userId", "name phone wallet cans securityMoneyPaid")
        .populate("products.productId")
        .populate("deliveryBoyId", "name phone")
        .populate("reviewId");

      return response.status(200).json({
        success: true,
        message: "Here's Your Queried Data",
        data: fetchedOrder,
      });
    }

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
 * This controller gets all the pending orders and search the pending orders with their name and phone number with pagination
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/orders/pendingOrders/:locationId?key
 */

module.exports.pendingOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { key } = request.query;
    let { itemsPerPage, pageNumber } = request.query;

    if (typeof key == "undefined" || key == null) {
      key = "";
    }

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    const pendingOrderCount = await OrderModal.find({
      locationId: locationId,
      status: { $in: ["RECEIVED", "ASSIGNED", "POSTPONED"] },
      isDeleted: false,
    }).count();

    const regex = new RegExp(key, 'i');
    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      status: { $in: ["RECEIVED", "ASSIGNED", "POSTPONED"] },
      isDeleted: false,
      $or: [
        { "deliveryAddress.name": { $regex: regex } },
        { "deliveryAddress.phoneNo": { $regex: key } },
      ],
    })
      .sort({ createdAt: 1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      message: "Orders found successfully jhasvfja!",
      pendingOrderCount: pendingOrderCount,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at PendingOrders in order/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Order!",
      data: error,
    });
  }
};

/// get all orders
module.exports.allOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      isDeleted: false,
      //  status: "RECEIVED" || "ASSIGNED" || "POSTPONED"
    })
      .sort({ createdAt: -1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
    console.log("Server Error at AllOrders in order/order => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Order!",
      data: error,
    });
  }
};

/**
 * This controller gets all the ungent orders and search the pending orders with their name and phone number
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/orders/urgentOrders/:locationId?key
 */
module.exports.urgentOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { key } = request.query;
    const { date } = request.query;

    if (typeof key == "undefined" || key == null) {
      key = "";
    }

    var createdAt;
    if (date != "All") {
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
      createdAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      status: "RECEIVED" || "ASSIGNED" || "POSTPONED",
      urgency: "URGENT",
      isDeleted: false,
      $and: [
        ...(date !== "All" ? [{ createdAt: createdAt }] : []),
        {
          $or: [
            { "deliveryAddress.name": { $regex: key, $options: "i" } },
            { "deliveryAddress.phoneNo": { $regex: key } },
          ],
        },
      ],
    })
      .sort({ createdAt: -1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      "Server Error at PendingOrders in order/order => Error : ",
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
 * This controller gets all the delivered orders and search the pending orders with their name and phone number
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/orders/deliveredOrders/:locationId?key
 */
module.exports.deliveredOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { key } = request.query;
    const { date } = request.query;
    let { itemsPerPage, pageNumber } = request.query;

    if (typeof key == "undefined" || key == null) {
      key = "";
    }

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    var createdAt;
    if (date != "All") {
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
      createdAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    const deliveredOrdersCount = await OrderModal.find({
      $and: [
        { locationId: locationId },
        { status: "DELIVERED" },
        ...(date !== "All" ? [{ deliveryTime: createdAt }] : []),
        { isDeleted: false },
      ],
    }).count();

    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      status: "DELIVERED",
      isDeleted: false,
      $and: [
        ...(date !== "All" ? [{ deliveryTime: createdAt }] : []),
        {
          $or: [
            { "deliveryAddress.name": { $regex: key, $options: "i" } },
            { "deliveryAddress.phoneNo": { $regex: key } },
          ],
        },
      ],
    })
      .sort({ updatedAt: -1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      deliveredOrdersCount: deliveredOrdersCount,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at PendingOrders in order/order => Error : ",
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
 * This controller gets all the cancelled orders and search the pending orders with their name and phone number
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/orders/cancelledOrders/:locationId?key
 */
module.exports.cancelledOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { key } = request.query;
    const { date } = request.query;

    if (typeof key == "undefined" || key == null) {
      key = "";
    }

    var createdAt;
    if (date != "All") {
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
      createdAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    const cancelOrdersCount = await OrderModal.find({
      $and: [
        { locationId: locationId },
        { status: "CANCELLED" },
        ...(date !== "All" ? [{ updatedAt: createdAt }] : []),
        { isDeleted: false },
      ],
    }).count();

    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      status: "CANCELLED",
      isDeleted: false,
      $and: [
        ...(date !== "All" ? [{ updatedAt: createdAt }] : []),
        {
          $or: [
            { "deliveryAddress.name": { $regex: key, $options: "i" } },
            { "deliveryAddress.phoneNo": { $regex: key } },
          ],
        },
      ],
    })
      .sort({ updatedAt: -1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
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
      cancelOrdersCount: cancelOrdersCount,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at PendingOrders in order/order => Error : ",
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
 * This controller gets all the received orders and search the pending orders with their name and phone number
 * @access    public  ["USER","SUPPLIER"]
 * @url       POST     api/v1/orders/receivedOrders/:locationId?key?date
 */
module.exports.receivedOrders = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { key, date, itemsPerPage, pageNumber, latitude, longitude } =
      request.query;
    const { slot } = request.body;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    if (typeof key == "undefined" || key == null) {
      key = "";
    }
    const regex = new RegExp(key, 'i');
    let filter = {
      locationId: locationId,
      isDeleted: false,
      $or: [
        { "deliveryAddress.name": { $regex: regex } },
        { "deliveryAddress.phoneNo": { $regex: key } },
      ],
      status: { $nin: ["DELIVERED", "CANCELLED"] },
    };

    if (date && moment(date, "YYYY-MM-DD", true).isValid()) {
      const endDateTime = new Date(date).getTime() + 24 * 60 * 60 * 1000;
      const endDate = moment(endDateTime).format("YYYY-MM-DD");

      // converting date and endDate of format 'YYYY-MM-DD' into ISO format
      // but setting UTC timezone to get the data in IST Timezone only
      const startUTCDateString = moment(date).utcOffset("+05:30").toISOString();
      const endUTCDateString = moment(endDate)
        .utcOffset("+05:30")
        .toISOString();

      const startUTCDate = new Date(startUTCDateString);
      const endUTCDate = new Date(endUTCDateString);
      filter.createdAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    if (slot != "All Time") {
      filter.slot = slot;
    }

    const fetchedOrder = await OrderModal.find(filter)
      .sort({ createdAt: 1 })
      .populate("userId", "name phone wallet cans securityMoneyPaid")
      .populate("products.productId")
      .populate("deliveryBoyId", "name phone");

    if (!fetchedOrder) {
      return response.status(500).json({
        success: false,
        message: "Failed to find order or LocationId does not exists!",
        data: null,
      });
    }
    var nearestOrder;
    // Calculate the distance between location and all pending order
    if (
      typeof latitude == "undefined" ||
      latitude == "null" ||
      latitude == "" ||
      longitude == "undefined" ||
      longitude == "null" ||
      longitude == ""
    ) {
      nearestOrder = {};
    } else {
      const ordersWithDistance = fetchedOrder.map((order) => {
        const orderLatitude = order.deliveryAddress.latitude;
        const orderLongitude = order.deliveryAddress.longitude;
        const distance = geolib.getDistance(
          { latitude, longitude },
          { latitude: orderLatitude, longitude: orderLongitude }
        );
        return { ...order.toObject(), distance };
      });

      //sort order on the basis of distance
      ordersWithDistance.sort((a, b) => a.distance - b.distance);

      //return nearest order
      nearestOrder = ordersWithDistance[0];
    }

    const totalRecievedOrderCount = await OrderModal.countDocuments(filter);

    return response.status(200).json({
      success: true,
      message: "Orders found successfully!",
      totalRecievedOrderCount: totalRecievedOrderCount,
      nearestOrder: nearestOrder,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at PendingOrders in order/order => Error : ",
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
 * This controller gets all the last delivered orders of users
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/orders/userlastordercheck/:locationId?noOfDays
 */
module.exports.userLastOrderCheck = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { noOfDays } = request.query;
    let { itemsPerPage, pageNumber } = request.query;

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    // Calculate the date that is 'noOfDays' ago from today
    const date = moment().subtract(noOfDays, "days").format("YYYY-MM-DD");

    const deliveredOrdersCount = await OrderModal.find({
      $and: [
        { locationId: locationId },
        { status: "DELIVERED" },
        { deliveryTime: { $lte: new Date(date) } },
        { isDeleted: false },
      ],
    }).count();

    const fetchedOrder = await OrderModal.find({
      locationId: locationId,
      status: "DELIVERED",
      isDeleted: false,
      deliveryTime: { $lte: new Date(date) },
    })
      .sort({ updatedAt: -1 })
      .skip(skipItems)
      .limit(itemsPerPage)
      .populate("userId", "name phone wallet cans securityMoneyPaid")
      .populate("products.productId")
      .populate("deliveryBoyId", "name phone");

    if (!fetchedOrder) {
      return response.status(500).json({
        success: false,
        message: "Failed to find order/LocationId does not exist!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Orders found successfully!",
      deliveredOrdersCount: deliveredOrdersCount,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at PendingOrders in order/order => Error : ",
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
 * This controller gets all the cancel order by months, aslo filter by firstOrder cancel
 * @access    public  ["SUPPLIER"]
 * @url       GET     api/v1/orders/cancelledordersbymonth/:locationId?month=&filter=
 */
module.exports.cancelledOrdersByMonth = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { itemsPerPage, pageNumber, month, year, filter } = request.query;

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    if (!month || isNaN(month) || month < 1 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Please provide a valid month (1-12)!",
        data: null,
      });
    }

    if (!year || isNaN(year) || year.length !== 4) {
      return response.status(400).json({
        success: false,
        message: "Please provide a valid year!",
        data: null,
      });
    }

    const startDate = moment()
      .year(year)
      .month(month - 1)
      .startOf("month");
    const endDate = moment(startDate).endOf("month");

    const query = {
      locationId: locationId,
      status: "CANCELLED",
      isDeleted: false,
      createdAt: {
        $gte: startDate.toDate(),
        $lte: endDate.toDate(),
      },
    };

    if (filter === "isFirstOrder") {
      query.isFirst = true;
    }

    const cancelOrdersCount = await OrderModal.find(query).count();

    const fetchedOrder = await OrderModal.find(query)
      .sort({ updatedAt: -1 })
      .skip(skipItems)
      .limit(itemsPerPage)
      .populate("userId", "name phone wallet cans securityMoneyPaid")
      .populate("products.productId")
      .populate("deliveryBoyId", "name phone");

    if (!fetchedOrder) {
      return response.status(500).json({
        success: false,
        message: "Failed to find orders or LocationId does not exist!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Orders found successfully!",
      cancelOrdersCount: cancelOrdersCount,
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at CancelledOrdersByMonth in order/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get orders!",
      data: error,
    });
  }
};

/**
 * This controller gets revenue generate by a user each month of a year
 * @access    public  ["SUPPLIER"]
 * @url       POST     api/v1/orders/getuserrevenuebyyear/:locationId/:userId
 */
module.exports.getUserRevenueByYear = async (request, response, next) => {
  try {
    const { locationId, userId } = request.params;
    const { year } = request.body;

    const userIdObjectId = new mongoose.Types.ObjectId(userId);

    // Validate year input
    if (!year || isNaN(year)) {
      return response.status(400).json({
        success: false,
        message: "Please provide a valid year value.",
        data: null,
      });
    }

    const revenueByMonth = {};

    for (let month = 1; month <= 12; month++) {
      const startDate = moment({ year, month: month - 1 }).startOf("month");
      const endDate = moment({ year, month: month - 1 }).endOf("month");

      const startUTCDate = moment(startDate).utcOffset("+05:30").toISOString();
      const endUTCDate = moment(endDate).utcOffset("+05:30").toISOString();

      const orders = await OrderModal.find({
        userId: userIdObjectId,
        locationId,
        createdAt: { $gte: startUTCDate, $lte: endUTCDate },
        paymentStatus: "COMPLETED",
        isDeleted: false,
      });

      let totalRevenue = 0;
      let totalOrders = 0;
      let totalCans = 0;

      for (const order of orders) {
        totalRevenue += order.finalPaymentAmount;
        totalOrders++;
        totalCans += order.cansForThisOrder;
      }

      const monthName = moment()
        .month(month - 1)
        .format("MMMM");
      revenueByMonth[monthName.toLowerCase()] = {
        totalAmount: totalRevenue,
        totalOrders,
        totalCans,
      };
    }

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [revenueByMonth],
    });
  } catch (error) {
    console.log("Server Error at getUserRevenueByYear: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to retrieve user revenue by year.",
      data: error,
    });
  }
};

/**
 * This controller creates a new payment method
 * @access    public  ["SUPPLIER"]
 * @route     POST     /api/v1/orders/payment-methods/:locationId
 */
module.exports.createPaymentMethod = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { paymentTypes, selectedPaymentTypes } = request.body;

    // Create a new payment method object
    const newPaymentMethod = new PaymentMethodsModel({
      locationId,
      paymentTypes,
      selectedPaymentTypes,
    });

    // Save the new payment method to the database
    const createdPaymentMethod = await newPaymentMethod.save();

    return response.status(201).json({
      success: true,
      message: "Payment method created successfully!",
      data: createdPaymentMethod,
    });
  } catch (error) {
    console.log("Server Error at createPaymentMethod: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create payment method.",
      data: error,
    });
  }
};

/**
 * This controller retrieves payment methods for a specific location
 * @access    public  ["SUPPLIER"]
 * @route     GET     /api/v1/orders/payment-types/:locationId
 */
module.exports.getPaymentsMethods = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    const paymentMethods = await PaymentMethodsModel.findOne({ locationId });

    if (!paymentMethods) {
      return response.status(404).json({
        success: false,
        message: "Payment methods not found for the specified locationId.",
      });
    }

    return response.status(200).json({
      success: true,
      message: "Payment methods retrieved successfully!",
      data: paymentMethods,
    });
  } catch (error) {
    console.log("Server Error at getPaymentsMethods: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to retrieve payment methods.",
      data: error,
    });
  }
};

///          api/v1/orders/updatealluserdetails
// no need this anymore by SUBHAJIT on 11-06-2023

module.exports.updateAllUsers = async (request, response, next) => {
  try {
    let count = 0;
    const orders = await OrderModal.find({
      status: { $in: ["PENDING", "DELIVERED", "RECEIVED", "POSTPOND"] },
    }).select("userId");

    for (const order of orders) {
      const userId = order.userId;

      // Find the user by userId in UserModal
      const user = await UserModel.findOne({ _id: userId }).select(
        "securityMoneyApplicable secureProducts securityMoneyPaid"
      );

      if (user) {
        // Check if the user has at least one order with the specified status
        const hasSecureOrder = await OrderModal.exists({
          userId: userId,
          status: { $in: ["PENDING", "DELIVERED", "RECEIVED", "POSTPOND"] },
        });

        if (hasSecureOrder) {
          // Update the user fields for secure order
          user.securityMoneyApplicable = false;
          user.secureProducts = [];
          user.securityMoneyPaid = 0;
        } else {
          // Update the user fields for non-secure order
          user.securityMoneyApplicable = true;
          user.secureProducts = [];
          user.securityMoneyPaid = 0;
        }
        console.log(userId);
        count++;
        console.log(count);
        await user.save();
      }
    }

    response.status(200).json({ message: "Users updated successfully." });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
};

