const UserModel = require("../../models/user");
const OrderModel = require("../../models/order");
const ProductModel = require("../../models/product");
const ReferralModel = require("../../models/referral"); //asdf
const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const OtpModel = require("../../models/otp");
// const CanReturnRecordModel = require("../../models/can-return");
const SecurityMoneyReturnModel = require("../../models/can-security-return");

const TransactionHistory = require("../../models/transaction-history");
const moment = require("moment");
const { default: mongoose } = require("mongoose");

const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");
const NotificationMessage = require("../../services/push-notification/notification-message");

const { generateHashPassword } = require("../../utils/hashPassword");

const {
  sendOtp,
  generateCode,
  verifyOtp,
} = require("../../services/otp-service/otp");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const notification = require("../../models/notification");
const { addPopUp } = require("../../services/pop-up/pop-up");

/**
 * This controller gets the details of individual user by Id
 * @access  public  role["USER","EMPLOYEE","LOCATION"]
 * @url   GET   api/v1/user/:userId
 */
module.exports.getUserById = async (request, response, next) => {
  try {
    const { userId } = request.params;

    const userFound = await UserModel.findOne({
      _id: userId,
      isDeleted: false,
    });

    if (!userFound) {
      return response.status(404).json({
        success: false,
        message: "Failed to find user or user with this Id does not exist!",
        data: userFound,
      });
    }

    const secureProducts = userFound.secureProducts;
    const productPromises = secureProducts.map(async (secureProduct) => {
      const product = await ProductModel.findById(secureProduct.product);
      return `${product.brandName} x ${secureProduct.numOfCans}    \u2794    ₹${secureProduct.amount}`;
    });

    const productNames = await Promise.all(productPromises);
    // console.log(productNames);

    return response.status(200).json({
      success: true,
      message: "User Found Successfully!",
      data: userFound,
      securedProductNames: productNames,
    });
  } catch (error) {
    console.log("Error in getUserById at user/user => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Unable to find the User!",
      data: error,
    });
  }
};

/**
 * This controller gets all the users
 * @access none,  role["BETATESTERS"]
 * @url   GET   api/v1/user/
 */
module.exports.getAllUsers = async (request, response, next) => {
  try {
    const usersFound = await UserModel.find();

    if (!usersFound) {
      return response.status(404).json({
        success: false,
        message: "Failed to find user or user  does not exists!",
        data: usersFound,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User found Successfully!",
      data: usersFound,
    });
  } catch (error) {
    console.log("Error in getAllUsers at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to find users!",
      data: error,
    });
  }
};

/**
 * This controller gets all the users of a individual location
 * @access none,  role["LOCATION"]
 * @url   GET   api/v1/users/location/:locationId
 */
module.exports.getUsersForLocation = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { itemsPerPage, pageNumber, filter } = request.query;
    const locationIdObjectId = new mongoose.Types.ObjectId(locationId);

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    let dbCount;
    let usersFound;

    if (filter === "Negative") {
      dbCount = await UserModel.find({
        currentLocation: locationIdObjectId,
        wallet: { $lt: 0 },
      }).count();

      usersFound = await UserModel.find({
        currentLocation: locationIdObjectId,
        wallet: { $lt: 0 },
      })
        .sort({ wallet: 1 })
        .skip(skipItems)
        .limit(itemsPerPage);
    } else if (filter === "Inactive") {
      const sevenDaysAgo = moment().subtract(7, "days");
      const userIds = await OrderModel.aggregate([
        {
          $match: {
            $and: [
              { status: "DELIVERED" },
              { deliveryTime: { $lt: moment().toDate() } },
              { userId: { $ne: null } },
            ],
          },
        },
        {
          $group: {
            _id: "$userId",
            lastDeliveryTime: { $max: "$deliveryTime" },
            pendingOrders: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$status",
                      ["PENDING", "ASSIGNED", "POSTPONED", "RECEIVED"],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $match: {
            $and: [
              { lastDeliveryTime: { $lt: sevenDaysAgo.toDate() } },
              { pendingOrders: 0 },
            ],
          },
        },
        {
          $project: {
            _id: 1,
          },
        },
      ]);
      const userIdList = userIds.map((user) => user._id);

      dbCount = await UserModel.find({
        _id: { $in: userIdList },
        currentLocation: locationIdObjectId,
      }).count();

      usersFound = await UserModel.find({
        _id: { $in: userIdList },
        currentLocation: locationIdObjectId,
      })
        .sort({ lastDeliveryTime: -1 })
        .skip(skipItems)
        .limit(itemsPerPage);
    } else if (filter === "Active") {
      const activeUserIds = await OrderModel.distinct("userId", {
        status: { $ne: "CANCELLED" },
        userId: { $ne: null },
      });

      const activeUserOrderCounts = await OrderModel.aggregate([
        {
          $match: {
            userId: { $in: activeUserIds },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: "$userId",
            orderCount: { $sum: 1 },
          },
        },
      ]);

      const activeUserIdsWithOrders = activeUserOrderCounts
        .filter((user) => user.orderCount > 0)
        .map((user) => user._id);

      dbCount = await UserModel.find({
        _id: { $in: activeUserIdsWithOrders },
        currentLocation: locationIdObjectId,
      }).count();

      usersFound = await UserModel.find({
        _id: { $in: activeUserIdsWithOrders },
        currentLocation: locationIdObjectId,
      })
        .sort({ createdAt: 1 })
        .skip(skipItems)
        .limit(itemsPerPage);
    } else if (filter === "NeverActive") {
      const userIdsWithOrders = await OrderModel.distinct("userId", {
        userId: { $ne: null },
      });

      // Find users whose orders are all in 'CANCELLED' status
      const neverActiveUserIds = await UserModel.distinct("_id", {
        $or: [
          { _id: { $nin: userIdsWithOrders } }, // Users with no orders
          {
            _id: { $in: userIdsWithOrders },
            _id: {
              $nin: await OrderModel.distinct("userId", {
                userId: { $in: userIdsWithOrders },
                status: { $ne: "CANCELLED" },
              }),
            },
          },
        ],
        currentLocation: locationIdObjectId,
      });

      dbCount = await UserModel.find({
        _id: { $in: neverActiveUserIds },
        currentLocation: locationIdObjectId,
      }).count();

      usersFound = await UserModel.find({
        _id: { $in: neverActiveUserIds },
        currentLocation: locationIdObjectId,
      })
        .sort({ createdAt: 1 })
        .skip(skipItems)
        .limit(itemsPerPage);
    } else {
      dbCount = await UserModel.find({
        currentLocation: locationIdObjectId,
      }).count();

      usersFound = await UserModel.find({
        currentLocation: locationIdObjectId,
      })
        .sort({ createdAt: -1 })
        .skip(skipItems)
        .limit(itemsPerPage);
    }

    if (!usersFound) {
      return response.status(404).json({
        success: false,
        message:
          "Failed to find user or user does not exist at this location Id!",
        data: usersFound,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Users found Successfully!",
      totalCount: dbCount,
      data: usersFound,
    });
  } catch (error) {
    console.log("Error in getUsersForLocation at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to find users!",
      data: error,
    });
  }
};

/**
 * This controller lets user edit its information
 * @access public role["USER"]
 * @url   PUT api/v1/user/:userId
 */
module.exports.updateUserById = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { name, email, dob, gender, addresses } = request.body;

    const updatedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          name: name,
          email: email,
          dob: dob,
          gender: gender,
          addresses: addresses,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User updated Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in updateUserById at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to Update User",
      data: error,
    });
  }
};

/**
 * This controller adds a particular address to a user
 * @access  public  role["USER"]
 * @url   PUT   api/v1/users/:userId/add-address
 */
module.exports.addAddressToUser = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { address } = request.body;
    // console.log(address);

    const updatedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $push: {
          addresses: address,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to add Address!",
        data: null,
      });
    }

    console.log(updatedUser);

    return response.status(200).json({
      success: true,
      message: "Address added Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in addAddressToUser at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to add Address to User",
      data: error,
    });
  }
};

/**
 * This controller removes a particular address from a user
 * @access  public  role["USER"]
 * @url   PUT   api/v1/users/:userId/addresses/:addressId
 */
module.exports.removeUserAddress = async (request, response, next) => {
  try {
    const { userId, addressIindex } = request.params;

    const updatedUser = await UserModel.findOne(
      {
        _id: userId,
      }
    );
    if (!updatedUser || !updatedUser.addresses || addressIindex < 0 || addressIindex >= updatedUser.addresses.length) {
      return response.status(404).json({
        success: false,
        message: "Failed to remove the Address!",
        data: null,
      });
    }

    updatedUser.addresses.splice(addressIindex, 1);
    await updatedUser.save();

    return response.status(200).json({
      success: true,
      message: "Address removed Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in removeAddress at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to remove Address to User",
      data: error,
    });
  }
};

/**
 * This controller updates a user's password
 * @access  public  role["USER"]
 * @url   PUT   api/v1/users/:userId/changePassword
 */
module.exports.updateUserPassword = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { password, confirmPassword } = request.body;
    if (password != confirmPassword) {
      return response.status(401).json({
        success: false,
        message: "Password And Confirm Password Did Not Matched!",
        data: null,
      });
    }

    const hashedPassword = await generateHashPassword(password);

    const updatedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          password: hashedPassword,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User updated Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in updateUserById at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to Update User",
      data: error,
    });
  }
};

/**
 * This controller updates a user's password, after forget password request
 * @access  public  role["USER"]
 * @url   PUT   api/v1/users/forgotPassword/changePassword
 */
module.exports.forgotPasswordUpdatePassword = async (
  request,
  response,
  next
) => {
  console.log(request.body);
  try {
    const { phone, password, confirmPassword } = request.body;
    if (password != confirmPassword) {
      return response.status(401).json({
        success: false,
        message: "Password And Confirm Password Did Not Matched!",
        data: null,
      });
    }

    const hashedPassword = await generateHashPassword(password);

    const updatedUser = await UserModel.findOneAndUpdate(
      {
        phone: phone,
      },
      {
        $set: {
          password: hashedPassword,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User updated Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in updateUserById at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to Update User",
      data: error,
    });
  }
};

/**
 * This controller adds a location in user collection
 * @access public role["USER"]
 * @url   POST api/v1/user/add-location
 */
module.exports.addUserToLocation = async (request, response, next) => {
  try {
    const { locationCode, userId } = request.body;
    const foundedLocation = await LocationModel.findOne({
      locationCode: locationCode,
      isDeleted: false,
    });
    if (!foundedLocation) {
      return response.status(404).json({
        success: false,
        message: "No supplier found with this code!",
        data: null,
      });
    }

    const user = await UserModel.findOne({ _id: userId, isDeleted: false });
    if (!user) {
      return response.status(400).json({
        success: false,
        message: "Invalid userId !",
        data: null,
      });
    }

    // if (user.currentLocation) {
    //   if (user.currentLocation.toString() === foundedLocation._id.toString()) {
    //     return response.status(200).json({
    //       success: false,
    //       message: "This location is already your current supplier!",
    //       data: null,
    //     });
    //   }
    // }

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      {
        $set: {
          currentLocation: foundedLocation._id,
        },
        $push: {
          previousLocation: foundedLocation._id,
        },
      },
      {
        new: true,
      }
    ).populate("currentLocation", "name qrCodeLink supplierId slots");

    //send user notification
    // const userChangeSupplierNotification = new NotificationMessage(
    //   "New Supplier",
    //   "Supplier added successfully"
    // );

    // await NotificationModel.create({
    //   title: userChangeSupplierNotification.title,
    //   body: userChangeSupplierNotification.body,
    //   notificationType: notificationType.USER,
    //   identifier: user._id,
    // });

    // await sendNotificationToMultiple(
    //   user.firebaseToken,
    //   userChangeSupplierNotification
    // );

    //Send notification to supplier

    const supplierUserAddedNotification = new NotificationMessage(
      `${updatedUser.name} just joined your store`,
      `Hurray!! New Customer onboarded`
    );

    //add notitfication for supplier
    await NotificationModel.create({
      title: supplierUserAddedNotification.title,
      body: supplierUserAddedNotification.body,
      notificationType: notificationType.LOCATION,
      identifier: foundedLocation._id,
      link: `userId:${user._id}`, // this may be conflit with production in future date - 17/07/2023
    });

    await sendNotificationToMultiple(
      foundedLocation.firebaseToken,
      supplierUserAddedNotification,
      "customerAdded"
    );

    if (!updatedUser) {
      return response.status(200).json({
        success: false,
        message: "Failed to add Location",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Location Added Successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in addLocation at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to add Location",
      data: error,
    });
  }
};

/**
 * This controller sends an OTP to a user's number, for updating the phone
 * @access public role["USER"]
 * @url   POST api/v1/user/change-phone
 */
exports.sendOtpToNewUserNumber = async (request, response) => {
  try {
    const { oldPhone, newPhone } = request.body;

    const user = await UserModel.findOne({ phone: oldPhone });

    if (!user) {
      return response.status(404).json({
        success: false,
        message: "User doesn't exists",
        data: null,
      });
    }

    const newUser = await UserModel.findOne({ phone: newPhone });

    if (newUser) {
      return response.status(409).json({
        success: false,
        message: "User With New PhoneNo Already Exist",
        data: null,
      });
    }

    // generate randome 4-digit code
    const code = generateCode();
    const hashCode = await generateHashPassword(code);

    const otp = await OtpModel.create({
      identifier: newPhone,
      code: hashCode,
    });

    const otpSent = await sendOtp(newPhone, code);

    if (!otpSent) {
      return response.status(500).json({
        success: false,
        message: "Failed to send otp ",
        data: null,
      });
    }
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Server error ${err}`,
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Successfully sent otp ",
    data: null,
  });
};

/**
 * This controller verifies a new user's number
 * @access public role["USER"]
 * @url   POST api/v1/user/change-phone/verify
 */
exports.verifyNewUserNumber = async (request, response) => {
  const { oldPhone, newPhone, code } = request.body;

  try {
    const valid = await verifyOtp(newPhone, code);

    if (!valid)
      return response.status(401).json({
        success: false,
        message: "Invalid Otp",
        data: null,
      });
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Internal Server error ${err}`,
      data: null,
    });
  }

  await OtpModel.deleteMany({
    identifier: newPhone,
  }),
    await UserModel.findOneAndUpdate(
      {
        phone: oldPhone,
      },
      {
        isPhoneVerified: true,
        phone: newPhone,
      }
    );

  return response.status(200).json({
    success: true,
    message: "Successfully updated phone number!",
    data: null,
  });
};

/**
 * This controller sends an OTP to a user's phone, for email update
 * @access public role["USER"]
 * @url   POST api/v1/user/change-email
 */
exports.sendOtpToNewUserEmail = async (request, response) => {
  try {
    const { phoneNo } = request.body;

    const user = await UserModel.findOne({ phone: phoneNo });

    if (!user) {
      return response.status(404).json({
        success: false,
        message: "User doesn't exists",
        data: null,
      });
    }

    // generate randome 4-digit code
    const code = generateCode();
    const hashCode = await generateHashPassword(code);

    const otp = await OtpModel.create({
      identifier: phoneNo,
      code: hashCode,
    });

    const otpSent = await sendOtp(phoneNo, code);

    if (!otpSent) {
      return response.status(500).json({
        success: false,
        message: "Failed to send otp ",
        data: null,
      });
    }
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Server error ${err}`,
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Successfully sent otp ",
    data: null,
  });
};

/**
 * This controller verifies a new user's email
 * @access public role["USER"]
 * @url   POST api/v1/user/change-email/verify
 */
exports.verifyNewUserEmail = async (request, response) => {
  console.log(request.body);
  const { phoneNo, email, code } = request.body;

  try {
    const valid = await verifyOtp(phoneNo, code);

    if (!valid)
      return response.status(401).json({
        success: false,
        message: "Invalid Otp",
        data: null,
      });
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Internal Server error ${err}`,
      data: null,
    });
  }

  await OtpModel.deleteMany({
    identifier: phoneNo,
  }),
    await UserModel.findOneAndUpdate(
      {
        phone: phoneNo,
      },
      {
        isEmailVerified: true,
        email: email,
      }
    );

  return response.status(200).json({
    success: true,
    message: "Successfully Added Email!",
    data: null,
  });
};

/**
 * This controller gets all notifications for a user
 * @access public role["USER"]
 * @url   POST api/v1/users/:userId/notifications
 */
exports.getNotificationByUserId = async (request, response) => {
  const { userId } = request.params;

  try {
    const notifications = await NotificationModel.find({
      $or: [
        { notificationType: notificationType.ALL_USER },
        {
          $and: [
            { notificationType: notificationType.USER },
            { identifier: userId },
          ],
        },
      ],
    }).sort({ createdAt: -1 });

    return response.status(200).json({
      success: true,
      message: "User notifications",
      data: notifications,
    });
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Internal Server error ${err}`,
      data: null,
    });
  }
};

/**
 * This controller allows a location to update the engaged cans of the user
 * @access public   role["LOCATION"]
 * @url  PUT  api/v1/users/:userId/cans-engaged
 */
module.exports.updateUserEngagedCans = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { cansEngaged } = request.body;

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      {
        $set: {
          emptyCans: cansEngaged,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "User updated successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log(
      "Server Error at updateUserEngagedCans in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update user!",
      data: error,
    });
  }
};

/**
 * This controller allows a location to update the user's wallet Balance
 * @access public   role["LOCATION"]
 * @url  PUT  api/v1/users/:userId/wallet
 */
module.exports.updateUserWalletBalance = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { newWalletBalance } = request.body;
    console.log(newWalletBalance);

    const user = await UserModel.findOne({
      _id: userId,
    }).select("wallet currentLocation");

    const { wallet: oldWalletBalance } = user;

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      {
        $set: {
          wallet: newWalletBalance,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }

    const diff = newWalletBalance - oldWalletBalance;

    let userWalletBalanceUpdateNotification;

    if (diff > 0) {
      userWalletBalanceUpdateNotification = new NotificationMessage(
        "Wallet Balance",
        `Rs ${diff} credited in your wallet`
      );
    } else {
      userWalletBalanceUpdateNotification = new NotificationMessage(
        "Wallet Balance",
        `Rs ${diff * -1} is debited from wallet`
      );
    }

    if (diff > 0) {
      const payment = new TransactionHistory({
        amount: diff,
        description: `Wallet money updated`,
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

    return response.status(200).json({
      success: true,
      message: "Wallet balance updated successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log(
      "Server Error at updateUserEngagedCans in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update user!",
      data: error,
    });
  }
};


//convert coins to wallet
exports.ConvertCoinToWallet = async (request, response) => {
  try {
    const { userId } = request.params;
    const { coinInput } = request.body;

    const user = await UserModel.findOne({ _id: userId });

    const { coin: oldCoinBalance, wallet: oldWalletBalance } = user;

    if (coinInput < 1000 || isNaN(coinInput)) {
      return response.status(200).json({
        success: false,
        message: "enter valid number of coins",
      });
    }

    if (coinInput > oldCoinBalance) {
      return response.status(200).json({
        success: false,
        message: "Insufficient coins.",
      });
    }

    const coinsToConvert = Math.floor(coinInput / 1000) * 1000;
    const coinsRemaining = oldCoinBalance - coinsToConvert;
    const moneyToTransfer = coinsToConvert / 100;

    const updateWalletBalance = oldWalletBalance + moneyToTransfer;
    const updatedCoinBalance = coinsRemaining;

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      {
        $set: {
          wallet: updateWalletBalance,
          coin: updatedCoinBalance,
        },
      },
      { new: true }
    );

    return response.status(200).json({
      success: true,
      message: "Wallet balance updated successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log(
      "Server Error at ConvertCoinToWallet in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update user!",
      data: error,
    });
  }
};

exports.getTotalCoins = async (request, response) => {
  try {
    const { userId } = request.params;

    const user = await UserModel.findOne({ _id: userId }).select("coin wallet");
    if (user) {
      return response.status(200).json({
        success: true,
        message: "coin number and Wallet money fetched",
        data: user,
      });
    } else {
      return response.status(200).json({
        success: true,
        message: "coin/wallet not found",
        data: user,
      });
    }
  } catch (error) {
    console.log(
      "Server Error at getTotalCoins in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get coins of user!",
      data: error,
    });
  }
};

exports.getReferralCode = async (request, response) => {
  // actual number of refrrals = { referrals - 5 }
  try {
    const { userId } = request.params;
    const userCode = await ReferralModel.findOne({ userId: userId });
    const refCount = userCode.referrals - 5;
    if (userCode) {
      return response.status(200).json({
        success: true,
        message: "Code sent",
        data: userCode,
        refCount: refCount,
      });
    } else {
      return response.status(500).json({
        success: false,
        message: "Code not found!",
        data: userCode,
      });
    }
  } catch (error) {
    console.log(
      "Server Error at getReferralCode in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get code!",
      data: error,
    });
  }
};

/**
 * This controller send an OTP for user's registration
 * @access public   role["USER"]
 * @url  PUT  api/v1/users/sendOTPForRegistration
 */
exports.sendOTPForRegisterUser = async (request, response) => {
  try {
    const { phone } = request.body;

    const user = await UserModel.findOne({ phone: phone });

    // Generate a 4-digit OTP (7777 for a specific number)
    const generateCode = (phone) => {
      return phone === "9116450742" ? "7777" : Math.floor(1000 + Math.random() * 9000).toString();
    };

    const code = generateCode(phone);
    const hashCode = await generateHashPassword(code);

    await OtpModel.create({
      identifier: phone,
      code: hashCode,
    });

    const otpSent = await sendOtp(phone, code);

    if (!otpSent) {
      return response.status(500).json({
        success: false,
        message: "Failed to send OTP",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Successfully sent OTP",
      data: null,
    });

  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Server error: ${err.message}`,
      data: null,
    });
  }
};

/**
 * This controller add every pincodes that user try to order from
 * @access private
 * @url   PUT /api/v1/add-pincodes/:userId
 */
module.exports.previousPincodesAddByUserId = async (
  request,
  response,
  next
) => {
  try {
    const { userId } = request.params;
    const { previousPincodes } = request.query;

    const addPreviousPincodes = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $push: {
          previousPincodes: previousPincodes,
        },
      },
      { new: true }
    );

    if (!addPreviousPincodes) {
      return response.status(500).json({
        success: false,
        message: "Failed to update user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User updated Successfully!",
      data: addPreviousPincodes,
    });
  } catch (error) {
    console.log("Error in updateUserById at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to Update User",
      data: error,
    });
  }
};

/**
 * This controller search the user by name and phone number of a individual location
 * @access none,  role["LOCATION"]
 * @url   GET   api/v1/users/locations/search/:locationId?key=
 */
module.exports.searchUsersByNameAndPhNo = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { key } = request.query;
    const usersFound = await UserModel.find({
      $and: [
        {
          currentLocation: locationId,
          $or: [
            { name: { $regex: key, $options: "i" } },
            { phone: { $regex: key } },
            { "addresses.houseNumber": { $regex: key, $options: "i" } },
            { "addresses.street": { $regex: key, $options: "i" } },
          ],
        },
      ],
    }).limit(15);

    if (!usersFound) {
      return response.status(404).json({
        success: false,
        message:
          "Failed to find user or user does not exist at this location Id!",
        data: usersFound,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User found successfully!",
      data: usersFound,
    });
  } catch (error) {
    console.log("Error in getUsersForLocation at user/user => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to find users!",
      data: error,
    });
  }
};

/**
 * This update the typesOfCan with quantity that user have with them
 * @access private ["SUPPLIER"]
 * @url   PUT /api/v1/:userId/updatesCans
 */
module.exports.UpdateTypesOfCanWithUserId = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { cans } = request.body;
    if (!Array.isArray(cans)) {
      return response.status(400).json({
        success: false,
        message: "Cans should be provided as an array.",
        data: null,
      });
    }
    const updateTypeOfCansWithUserId = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      {
        $set: {
          cans,
        },
      },
      { new: true }
    );

    if (!updateTypeOfCansWithUserId) {
      return response.status(500).json({
        success: false,
        message: "Failed to update types of can for user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User types of can updated Successfully!",
      data: updateTypeOfCansWithUserId,
    });
  } catch (error) {
    console.log(
      "Error in updateUserByTypesOfCans at user/user => Error : ",
      error.message
    );
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to Update User by types of cans",
      data: error,
    });
  }
};

/**
 * This controller update a particular address from a user
 * @access  public  role["USER"]
 * @url   PUT   api/v1/users/:userId/update-address/:addressId/:index
 */
module.exports.updateUserAddress = async (request, response, next) => {
  try {
    const { userId, addressId } = request.params;

    let addressIndex = request.params.index;
    let addressObjectId;
    if (addressId === "null") {
      const user = await UserModel.findById(userId);
      addressObjectId = user.addresses[addressIndex]._id;
    } else {
      addressObjectId = addressId;
    }


    const { address } = request.body;

    const updatedUser = await UserModel.findOneAndUpdate(
      {
        _id: userId,
        "addresses._id": addressObjectId,
      },
      {
        $set: {
          "addresses.$.name": address.name,
          "addresses.$.phoneNo": address.phoneNo,
          "addresses.$.houseNumber": address.houseNumber,
          "addresses.$.floor": address.floor,
          "addresses.$.deliveryFloor": address.deliveryFloor,
          "addresses.$.isLiftAvailable": address.isLiftAvailable,
          "addresses.$.landmark": address.landmark,
          "addresses.$.street": address.street,
          "addresses.$.city": address.city,
          "addresses.$.state": address.state,
          "addresses.$.pincode": address.pincode,
          "addresses.$.latitude": address.latitude,
          "addresses.$.longitude": address.longitude,
          "addresses.$.addressType": address.addressType,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update the user's Address!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "User's Address updated Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log("Error in updateUserAddress at user/user => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error!Failed to update Address to User",
      data: error,
    });
  }
};

/**
 * This controller allows a user to add wallet Balance
 * @access public   role["USER"]
 * @url  PUT  api/v1/users/:userId/add-wallet-money
 */
module.exports.addMoneyToUserWallet = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { amountToBeAdded } = request.body;

    const user = await UserModel.findOne({ _id: userId }).select(
      "wallet firebaseToken currectLocation"
    );

    if (!user) {
      return response.status(404).json({
        success: false,
        message: "User not found",
        data: null,
      });
    }

    const newBalance = user.wallet + amountToBeAdded;

    user.wallet = newBalance;

    await user.save();

    const payment = new TransactionHistory({
      amount: amountToBeAdded,
      description: `Money successfully added to wallet`,
      transactionAction: "CREDIT",
      type: "WALLET",
      // locationId: "633950dedbe5289053dbff83", // wrong method to remove null check bug from frontend
      locationId: user.currentLocation,
      userId: userId,
    });

    await payment.save();

    let userWalletBalanceUpdateNotification;

    userWalletBalanceUpdateNotification = new NotificationMessage(
      "Wallet Balance",
      `Rs ${amountToBeAdded} succesfully added in your wallet`
    );

    //add notitfication for user
    await NotificationModel.create({
      title: userWalletBalanceUpdateNotification.title,
      body: userWalletBalanceUpdateNotification.body,
      notificationType: notificationType.USER,
      identifier: user._id,
    });
    //send push notification to user
    await sendNotificationToMultiple(
      user.firebaseToken,
      userWalletBalanceUpdateNotification
    );

    await addPopUp(
      userWalletBalanceUpdateNotification.title,
      userWalletBalanceUpdateNotification.body,
      "USER",
      user._id,
      "TRANSACTION"
    );

    return response.status(200).json({
      success: true,
      message: "Wallet balance updated successfully!",
    });
  } catch (error) {
    console.log(
      "Server Error at addMoneyToUserWallet in user/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update user!",
      data: error,
    });
  }
};

/**
 * this controller will Updates the user's security money returned and related fields
 * @access public  role["USER"]
 * @route PUT /api/v1/users/:userId/locations/:locationId/return-security-deposit
 */
module.exports.updateUserSecurityMoneyReturned = async (
  request,
  response,
  next
) => {
  try {
    const { userId, locationId } = request.params;
    const returnData = request.body;

    const user = await UserModel.findById(userId);
    if (!user) {
      return response.status(404).json({
        success: false,
        message: "User not found",
        data: null,
      });
    }

    const location = user.currentLocation.find(
      (loc) => loc._id.toString() === locationId
    );
    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    let totalAmount = 0;

    Object.entries(returnData).forEach(([productId, noOfCans]) => {
      user.secureProducts.forEach((secureProduct) => {
        if (secureProduct.product.toString() === productId) {
          const pricePerCan = secureProduct.amount / secureProduct.numOfCans;
          const amount = pricePerCan * noOfCans;
          totalAmount += amount;

          secureProduct.numOfCans -= noOfCans;
          secureProduct.amount -= amount;

          user.emptyCans -= noOfCans;
          user.securityMoneyPaid -= amount;

          // Update the cans field and remove product if quantity becomes zero
          user.cans = user.cans.map((can) => {
            if (can.typeOfCan.toString() === productId) {
              can.quantity -= noOfCans;
              if (can.quantity <= 0) {
                return null; // Remove the product from the array
              }
            }
            return can;
          });
        }
      });
    });

    user.securityMoneyReturned = {
      amount: totalAmount,
      date: new Date(),
    };

    user.secureProducts = user.secureProducts.filter(
      (secureProduct) => secureProduct.numOfCans > 0
    );

    await user.save();

    // Create a new canReturnRecord
    const canReturnRecord = new CanReturnRecord({
      amount: totalAmount,
      userId,
      locationId,
      cans: user.cans,
    });
    await canReturnRecord.save();

    // Create another record using the securityMoneyReturn model
    const securityMoneyReturnRecord = new SecurityMoneyReturnModel({
      amount: totalAmount, // Example value for the amount
      userId,
      locationId,
      cans: user.cans, // Example value for the cans
    });
    await securityMoneyReturnRecord.save();

    return response.status(200).json({
      success: true,
      message: "Security money updated successfully!",
    });
  } catch (error) {
    console.log(
      "Server Error at updateUserSecurityMoneyReturned => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update security money",
      data: error,
    });
  }
};


// Define the function to send notifications to all users
module.exports.sendNotificationsToUsers = async () => {
  try {
    // Fetch all users from the database
    const allUsers = await UserModel.find();

    let count = 0;
    const chunkSize = 500;

    // Your notification messages
    const rainNotificationMessage = new NotificationMessage(
      "⏳ Delivery Delay due to Rain 🌧️",
      "🌧️ Rain-kissed Delivery: Our Journey Takes a Moment to Enjoy the Shower. ☔"
    );

    // Loop through users in chunks and send notifications
    for (let i = 0; i < allUsers.length; i += chunkSize) {
      const chunk = allUsers.slice(i, i + chunkSize);

      await Promise.all(
        chunk.map(async (user) => {
          // Send both in-app and push notifications
          // await sendNotificationToDevice(
          //   user._id,
          //   rainNotificationMessage.title,
          //   rainNotificationMessage.body
          // );

          await sendNotificationToMultiple(
            user.firebaseToken,
            rainNotificationMessage
          );

          console.log("Notifications sent to user:", user._id);
          count++;
          console.log("Notifications sent:", count);

          // Create a new notification and save it to the NotificationModel
          const newNotification = new NotificationModel({
            title: rainNotificationMessage.title,
            body: rainNotificationMessage.body,
            notificationType: notificationType.USER,
            identifier: user._id,
          });
          await newNotification.save();
        })
      );
    }

    console.log("Notifications sent to all users successfully!");
  } catch (error) {
    console.error("Error sending notifications:", error);
  }
};


module.exports.userRevenueDaily = async (request, response, next) => {
  try {
    const { userId } = request.params;
    var { year, month } = request.body;
    month = parseInt(month);
    let nextYear;
    let nextMonth;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 1;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    const monthStartString = moment(`${year}-${month}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment(`${nextYear}-${nextMonth}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthStart = new Date(monthStartString);
    const monthEnd = new Date(monthEndString);

    const deliveredOrders = await OrderModel.find(
      {
        userId: userId,
        deliveryTime: { $gte: monthStart, $lte: monthEnd },
      }
    ).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");
    const details = {};
    for (let date = moment(monthStart); date.isBefore(monthEnd); date.add(1, 'day')) {
      details[date.format('D')] = [{ count: 0, totalAmount: 0 }]
    }

    deliveredOrders.forEach(order => {
      const dateTime = moment(order.deliveryTime);
      const day = dateTime.format('D');
      details[day][0].count += 1;
      details[day][0].totalAmount += order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [details]
    });
  } catch (error) {
    console.log(
      "Error at orderStatsDetailsByDate in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};


module.exports.userRevenueMonthly = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { year } = request.body;

    const yearStart = moment("" + year + "-01-01")
      .utcOffset("+05:30")
      .toISOString();
    const yearEnd = moment("" + (parseInt(year) + 1) + "-01-01")
      .utcOffset("+05:30")
      .toISOString();
    const deliveredOrders = await OrderModel.find(
      {
        userId: userId,
        deliveryTime: { $gte: yearStart, $lte: yearEnd },
      }
    ).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");

    const details = {};
    for (let date = moment(yearStart); date.isBefore(yearEnd); date.add(1, 'month').startOf('month')) {
      details[date.format('MMMM')] = [{ count: 0, totalAmount: 0 }];
    }

    deliveredOrders.forEach(order => {
      const dateTime = moment(order.deliveryTime);
      const monthName = dateTime.format('MMMM');

      details[monthName][0].count += 1;
      details[monthName][0].totalAmount += order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [details]
    });
  } catch (error) {
    console.log(
      "Error at graphOrderStatsByMonth in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};


module.exports.userRevenueYearly = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const currentYear = parseInt(moment().year());
    const startYear = 2022;
    const details = {}
    for (let year = startYear; year <= currentYear; year++) {
      details[year] = [{ count: 0, totalAmount: 0 }];
    }
    const deliveredOrders = await OrderModel.find(
      {
        userId: userId,
        status: "DELIVERED",
      }
    ).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");

    deliveredOrders.forEach(order => {
      const dateTime = moment(order.deliveryTime);
      const year = dateTime.format('YYYY');
      details[year][0].count += 1;
      details[year][0].totalAmount += order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [details]
    });

  } catch (error) {
    console.log(
      "Error at graphOrderStatsByYear in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

