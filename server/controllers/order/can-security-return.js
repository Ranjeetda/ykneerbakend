const mongoose = require("mongoose");
const ProductModel = require("../../models/product");
const UserModel = require("../../models/user");
const SecurityMoneyReturnModel = require("../../models/can-security-return");
const crypto = require("crypto");
const moment = require("moment");

/**
 * This controller calculates the total security money for an order
 * @access      public  role['USER']
 * @url         POST     api/v1/orders/total-security-money/:locationId/:userId
 */
module.exports.totalSecurityMoney = async (request, response) => {
  try {
    const { locationId, userId } = request.params;
    const { orderItems, isFirstOrder } = request.body;
    const user = await UserModel.findById(userId);
    let securityMoney = 0;
    let secureProductsText = "";

    if (!user.securityMoneyApplicable) {
      user.securityMoneyPaid = 0;
      user.secureProducts = [];
    } else {
      if (isFirstOrder === false) {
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
                const product = await ProductModel.findOne({
                  _id: productId,
                  locationId,
                });
                const difference = numOfCans - secureProduct.numOfCans;
                const amount = difference * product.securityMoney;
                user.securityMoneyPaid += amount;
                secureProduct.numOfCans = numOfCans;
                secureProduct.amount = numOfCans * product.securityMoney;

                if (amount > 0) {
                  const productName = `${difference} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
                    }`;
                  const formattedAmount = `₹${amount}`;
                  secureProductsText += `${productName} -> ${formattedAmount}\n`;
                }
              }
              break;
            }
          }

          if (!foundItems) {
            const product = await ProductModel.findOne({
              _id: productId,
              locationId,
            });
            const amount = numOfCans * product.securityMoney;
            user.securityMoneyPaid += amount;
            user.secureProducts.push({
              product: {
                _id: productId,
              },
              numOfCans,
              amount,
            });

            if (amount > 0) {
              const productName = `${numOfCans} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
                }`;
              const formattedAmount = `₹${amount}`;
              secureProductsText += `${productName} -> ${formattedAmount}\n`;
            }
          }
        }

        // Calculate the remaining security money after deducting the paid amount
        const remainingSecurityMoney =
          user.securityMoneyPaid - existingSecurityMoney;
        user.securityMoneyPaid =
          remainingSecurityMoney > 0 ? remainingSecurityMoney : 0;
        securityMoney = user.securityMoneyPaid;
      } else {
        // Calculate the security money for the first order
        for (const item of orderItems) {
          const productId = Object.keys(item)[0];
          const numOfCans = Object.values(item)[0];
          const product = await ProductModel.findOne({
            _id: productId,
            locationId,
          });
          const amount = numOfCans * product.securityMoney;
          securityMoney += amount;

          if (amount > 0) {
            const productName = `${numOfCans} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
              }`;
            const formattedAmount = `₹${amount}`;
            secureProductsText += `${productName} -> ${formattedAmount}\n`;
          }
        }
      }
    }

    // Remove the trailing \n character
    secureProductsText = secureProductsText.trim();

    return response.status(200).send({
      success: true,
      message: "Total security money calculated successfully!",
      totalSecurityMoney: securityMoney,
      secureProducts: secureProductsText,
    });
  } catch (error) {
    console.error(error);
    return response.status(400).json({
      success: false,
      message: "Error calculating total security money",
      error: error.message,
    });
  }
};

/**
 * This controller fetch all securireProduct and cans user have
 * @access      public  role['USER']
 * @url         GET     api/v1/orders/:userId/fetch-secureproducts-and-cans
 */
module.exports.fetchSecurityRetrunByUserId = async (
  request,
  response,
  next
) => {
  try {
    const { userId } = request.params;

    const user = await UserModel.findOne({
      _id: userId,
    })
      .select("securityMoneyPaid secureProducts cans emptyCans")
      .populate({
        path: "secureProducts.product",
        model: ProductModel,
        select: "brandName qtyInLiters type imageLink",
      });

    const cansData = [
      {
        product: {
          productId: "",
          brandName: "RO Cans",
          type: "Water Can",
          qtyInLiters: 20,
          imageLink:
            "https://waterdrop123.s3.ap-south-1.amazonaws.com/Water+Cans/Normal/All/Custom.png",
        },
        numOfCans: user.emptyCans,
        amount: 0,
      },
    ];

    //  user.cans = cansData;

    return response.status(200).json({
      success: true,
      message: "successfully ",
      data: user,
      cans: cansData,
    });
  } catch (error) {
    console.error(error);
    return response.status(400).json({
      success: false,
      message: "Error in fetching security money and cans return",
      error: error.message,
    });
  }
};

/**
 * This controller fetch all securireProduct and cans user have
 * @access      public  role['USER']
 * @url         GET     api/v1/orders/:userId/fetch-securitymoney-can-return
 */
module.exports.fetchSecurityMoneyReturnRecord = async (
  request,
  response
) => {
  try {
    const { userId } = request.params;
    const returnRequest = await SecurityMoneyReturnModel.find({
      userId
    })
    if (!returnRequest) {
      return response.status(404).json({
        success: false,
        message: "Record not found",
        data: null
      });
    }
    return response.status(200).json({
      success: true,
      message: "successfully ",
      data: returnRequest
    });
  } catch (error) {
    console.error(error);
    return response.status(400).json({
      success: false,
      message: "Error in fetching security money and cans return",
      error: error.message,
    });
  }
};

/*
 * This controller will create new security Money request model in db
 * @access      public  role['USER']
 * @url         POST     api/v1/orders/:locationId/:userId/create-securitymoney-can-return
 */
module.exports.createSecurityMoneyReturnRecord = async (
  request,
  response,
  next
) => {
  try {
    const { userId, locationId } = request.params;
    const { type, cans, deliveryAddress } = request.body;

    // Find the user profile
    const userProfile = await UserModel.findById(userId)
      .select("currentLocation emptyCans secureProducts securityMoneyPaid")
      .populate({
        path: "currentLocation",
        select: "locationId phone",
      });

    if (!userProfile) {
      return response
        .status(404)
        .json({ message: "User or location not found" });
    }

    // Extract phone from the user profile's location
    const location = userProfile.currentLocation;
    const locationPhone = location.phone;

    // Initialize variables to keep track of removed items and total amount
    let removedItems = [];
    let totalAmount = 0;
    let totalNumberOfCansReturned = 0;

    // Process the cans from the request body and update the secureProducts in the user profile
    for (const [productId, quantity] of Object.entries(cans)) {
      // Skip processing if quantity is 0
      if (quantity === 0) {
        continue;
      }
      const secureProductIndex = userProfile.secureProducts.findIndex(
        (sp) => sp.product.toString() === productId && sp.numOfCans >= quantity
      );

      if (secureProductIndex !== -1) {
        const secureProduct = userProfile.secureProducts[secureProductIndex];

        // Calculate the amount for the removed items
        const unitPrice = secureProduct.amount / secureProduct.numOfCans; // Updated: Calculate unit price
        const removedAmount = unitPrice * quantity;
        totalAmount += removedAmount;
        totalNumberOfCansReturned += quantity;

        // Update the secureProducts in the user profile
        if (secureProduct.numOfCans === quantity) {
          userProfile.secureProducts.splice(secureProductIndex, 1);
        } else {
          userProfile.secureProducts[secureProductIndex].numOfCans -= quantity;
          userProfile.secureProducts[secureProductIndex].amount -=
            removedAmount;
        }

        const productDetails = await ProductModel.findById(
          secureProduct.product
        );

        // Add the removed item details to the list
        removedItems.push({
          productId: productDetails._id,
          brandName: productDetails.brandName,
          qtyInLiters: productDetails.qtyInLiters,
          quantites: quantity,
          unitPrice: unitPrice, // Updated: Use the calculated unit price
          totalPrice: removedAmount, // Updated: Calculate total price
          type: productDetails.type,
          imageLink: productDetails.imageLink,
        });
      }
    }

    userProfile.securityMoneyPaid = userProfile.securityMoneyPaid - totalAmount;
    if (userProfile.emptyCans > totalNumberOfCansReturned) {
      userProfile.emptyCans = userProfile.emptyCans - totalNumberOfCansReturned;
    } else {
      userProfile.emptyCans = 0;
    }

    // Save the updated user profile
    await userProfile.save();

    // Check if any valid cans were processed
    if (removedItems.length === 0) {
      return response
        .status(400)
        .json({ message: "No valid cans found to process." });
    }

    // Generate a random returnRecordId
    const returnRecordId = crypto.randomBytes(10).toString("hex");

    // Create a new record in the db using securityMoneyReturnModel
    const returnRecord = await SecurityMoneyReturnModel.create({
      returnRecordId,
      amount: totalAmount,
      userId,
      type: type,
      locationId,
      locationPhone,
      deliveryAddress: deliveryAddress,
      cans: removedItems,
    });

    return response.status(200).json({
      success: true,
      message: "Security money updated successfully!",
      data: returnRecord,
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

/*
 * This controller will remove security Money request model in db
 * @access      public  role['Location']
 * @url         POST     api/v1/orders/:locationId/:userId/cancel-securitymoney-can-return
 */
module.exports.cancelSecurityMoneyReturnRecord = async (request, response) => {
  try {
    // Extract necessary data from request parameters and body
    const { returnRecordId } = request.params;
    const { description } = request.body;

    // Find the return record to cancel
    const returnRecord = await SecurityMoneyReturnModel.findById(returnRecordId);

    if (!returnRecord || returnRecord.status === "CANCELLED" || returnRecord.status === "COMPLETED") {
      return response
        .status(404)
        .json({ message: "Return record not found" });
    }

    const userProfile = await UserModel.findById(returnRecord.userId)
      .select("currentLocation emptyCans secureProducts securityMoneyPaid")
      .populate({
        path: "currentLocation",
        select: "locationId phone",
      });

    if (!userProfile) {
      return response
        .status(404)
        .json({ message: "User or location not found" });
    }

    // Revert the changes made during the return process
    for (const removedItem of returnRecord.cans) {
      // Find the corresponding secure product in the user profile
      const secureProductIndex = userProfile.secureProducts.findIndex(
        (sp) => {
          console.log(`Secure products ${sp.product} Removed Item ${removedItem.productId} ${sp.product.toString() === removedItem.productId.toString()}`);
          return sp.product.toString() === removedItem.productId.toString();
        }
      );

      if (secureProductIndex !== -1) {
        // Update the secureProducts in the user profile
        userProfile.secureProducts[secureProductIndex].numOfCans += removedItem.quantites;
        userProfile.secureProducts[secureProductIndex].amount += removedItem.totalPrice;
      } else {
        userProfile.secureProducts.push({ product: removedItem.productId, numOfCans: removedItem.quantites, amount: removedItem.totalPrice });
      }
      // Revert the changes to security money paid and empty cans
      userProfile.securityMoneyPaid += removedItem.totalPrice;
      userProfile.emptyCans += removedItem.quantites;
    }

    // Save the user Profile
    await userProfile.save();
    // Remove the return record from the database
    returnRecord.description = description;
    returnRecord.status = "CANCELLED";
    await returnRecord.save();

    return response.status(200).json({
      success: true,
      message: "Return record canceled successfully!",
    });
  } catch (error) {
    console.log(
      "Server Error at cancelSecurityMoneyReturnRecord => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to cancel return record",
      data: error,
    });
  }
};


/*
 * This controller will create new can return request model in db
 * @access      public  role['USER']
 * @url         POST     api/v1/orders/:locationId/:userId/create-can-return-request
 */
module.exports.saveUserProfileAndCreateRecord = async (
  request,
  response,
  next
) => {
  try {
    const { userId, locationId } = request.params;
    const { type, deliveryAddress, numOfCans } = request.body;

    if (numOfCans <= 0) {
      return response
        .status(404)
        .json({ message: "Number of Cans must be one or more" });
    }

    // Get the user data from the database based on the provided userId
    const user = await UserModel.findById(userId)
      .select("currentLocation emptyCans")
      .populate({
        path: "currentLocation",
        select: "locationId phone",
      });

    // console.log(user)

    if (!user) {
      return response.status(404).json({ error: "User not found" });
    }

    // Extract the locationId and phone from the user profile's location
    const location = user.currentLocation;
    const locationPhone = location.phone;

    // Subtract numOfCans from emptyCans in the user data
    user.emptyCans = user.emptyCans - numOfCans;

    // Save the updated user profile
    await user.save();

    // Generate a random returnRecordId
    const returnRecordId = crypto.randomBytes(10).toString("hex");

    // Create a new record using the SecurityMoneyReturn model
    const newRecord = new SecurityMoneyReturnModel({
      returnRecordId,
      userId,
      locationId,
      locationPhone,
      status: "PENDING",
      type,
      deliveryAddress,
      cans: [
        {
          // productId: "64b581e310e42f403de47247",
          productId: new mongoose.Types.ObjectId("64b581e310e42f403de47247"),
          brandName: "RO Cans",
          qtyInLiters: 20,
          quantites: numOfCans,
          unitPrice: 0,
          totalPrice: 0,
          type: "Water Can",
          imageLink:
            "https://waterdrop123.s3.ap-south-1.amazonaws.com/Water+Cans/Normal/All/Custom.png",
        },
      ],
      amount: 0,
    });

    // Save the new record
    await newRecord.save();

    // Respond with the newly created data
    return response.status(200).json({
      success: true,
      message: "can return request placed successfully!",
      data: newRecord,
    });
  } catch (error) {
    console.log(
      "Server Error at saveUserProfileAndCreateRecord => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create can return request",
      data: error,
    });
  }
};

/**
 * This controller will complete the retun request for cans and security money
 * @access      public  role['USER']
 * @url         PUT     api/v1/orders/:returnRecordId/complete-securitymoney-can-return
 */
module.exports.completeSecurityMoneyReturnRecord = async (
  request,
  response,
  next
) => {
  try {
    const { returnRecordId } = request.params;

    const returnRecord = await SecurityMoneyReturnModel.findOne({
      returnRecordId: returnRecordId,
    });
    if (!returnRecord) {
      return response.status(404).json({
        success: false,
        message: "Return record not found",
        data: null,
      });
    }

    returnRecord.status = "COMPLETED";
    await returnRecord.save();

    return response.status(200).json({
      success: true,
      message: "Security money return record completed successfully!",
      data: returnRecord,
    });
  } catch (error) {
    console.log(
      "Server Error at completeSecurityMoneyReturnRecord => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to complete security money return record",
      data: error,
    });
  }
};

/**
 * This controller will get all the security Money request and can return request by userId
 * @access      public  role['USER']
 * @url         GET     api/v1/orders/:userId/fetch-securitymoney-can-return
 */
module.exports.getAllSecurityMoneyAndCansReturnByUserId = async (
  request,
  response,
  next
) => {
  try {
    const { userId } = request.params;

    const securityMoneyReturnRecord = await SecurityMoneyReturnModel.find({
      userId,
    })
      .sort({ createdAt: -1 })
      .populate("locationId", "phone customerCare");

    if (!securityMoneyReturnRecord) {
      return response.status(404).json({
        success: false,
        message: "no return request found",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Security money or cans return request fetch successfully!",
      data: securityMoneyReturnRecord,
    });
  } catch (error) {
    console.log(
      "Server Error at createSecurityMoneyReturnRecord => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create security money return record",
      data: error,
    });
  }
};

/**
 * This controller will get all the pending security Money request and can return request by locationId
 * @access      public  role['LOCATION']
 * @url         GET     api/v1/orders/location/:locationId/fetch-securitymoney-can-return/pending
 */
module.exports.getAllPendingSecurityMoneyAndCansReturnByLocationId = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;

    const securityMoneyReturnRecord = await SecurityMoneyReturnModel.find({
      locationId,
      status: "PENDING",
    })
      .sort({ createdAt: -1 })
      .populate("locationId", "phone customerCare");

    const securityMoneyReturnRecordCount = await SecurityMoneyReturnModel.find({
      locationId,
      status: "PENDING",
    }).count();

    if (!securityMoneyReturnRecord || securityMoneyReturnRecord.length === 0) {
      return response.status(404).json({
        success: false,
        message: "No return request found for this location",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Security money or cans return request fetched successfully!",
      data: securityMoneyReturnRecord,
      count: securityMoneyReturnRecordCount,
    });
  } catch (error) {
    console.log(
      "Server Error at getAllSecurityMoneyAndCansReturnByLocationId => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch security money return records",
      data: error,
    });
  }
};

/**
 * This controller will get all the completed security Money request and can return request by locationId
 * @access      public  role['LOCATION']
 * @url         GET     api/v1/orders/location/:locationId/fetch-securitymoney-can-return/completed
 */
module.exports.getAllCompletedSecurityMoneyAndCansReturnByLocationId = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;
    const { date } = request.query;

    var updatedAt;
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
      updatedAt = { $gte: startUTCDate, $lt: endUTCDate };
    }

    const securityMoneyReturnRecord = await SecurityMoneyReturnModel.find({
      $and: [
        { locationId: locationId },
        { status: "COMPLETED" },
        ...(date !== "All" ? [{ updatedAt: updatedAt }] : []),
      ],
    })
      .sort({ createdAt: -1 })
      .populate("locationId", "phone customerCare");

    const securityMoneyReturnRecordCount = await SecurityMoneyReturnModel.find({
      $and: [
        { locationId: locationId },
        { status: "COMPLETED" },
        ...(date !== "All" ? [{ updatedAt: updatedAt }] : []),
      ],
    }).count();

    if (!securityMoneyReturnRecord || securityMoneyReturnRecord.length === 0) {
      return response.status(404).json({
        success: false,
        message: "No return request found for this location",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Security money or cans return request fetched successfully!",
      data: securityMoneyReturnRecord,
      count: securityMoneyReturnRecordCount,
    });
  } catch (error) {
    console.log(
      "Server Error at getAllSecurityMoneyAndCansReturnByLocationId => Error: ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch security money return records",
      data: error,
    });
  }
};
