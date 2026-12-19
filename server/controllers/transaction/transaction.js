const mongoose = require("mongoose");
const TransactionModel = require("../../models/transaction");
const TransactionHistoryModel = require("../../models/transaction-history");

/**
 * This controller helps in creating a transaction
 * @access public   role["USER"]
 * @url = POST  /api/v1/transaction/
 */
module.exports.addTransaction = async (request, response, next) => {
  console.log(request.body);
  try {
    const {
      txStatus,
      cashfreeOrderId,
      userId,
      orderId,
      deliveryBoyId,
      locationId,
      supplierId,
      type,
      orderAmount,
      paymentMode,
      txTime,
      signature,
      txMsg,
      referenceId,
    } = request.body;

    // creating transation and returning it
    const transaction = await TransactionModel.create({
      txStatus,
      cashfreeOrderId,
      userId,
      orderId,
      deliveryBoyId,
      locationId,
      supplierId,
      type,
      orderAmount,
      paymentMode,
      txTime,
      signature,
      txMsg,
      referenceId,
    });

    if (!transaction) {
      return response.status(500).json({
        success: false,
        message: "Failed to add Transaction!",
        data: null,
      });
    }

    return response.status(201).json({
      success: true,
      message: "Transaction created successfully!",
      data: transaction,
    });
  } catch (error) {
    console.log(
      "Error at addTransaction in transaction/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create transaction",
      data: null,
    });
  }
};

/**
 * This controller helps in getting a specific transaction based on transactionId
 * @access public   role["USER","LOCATION"]
 * @url = GET  /api/v1/transaction/:transactionId
 */
module.exports.getTransactionById = async (request, response, next) => {
  try {
    const { transactionId } = request.params;
    //finding transaction by id and returning it

    const transaction = await TransactionModel.findOne({ _id: transactionId });

    if (!transaction) {
      return response.status(404).json({
        success: false,
        message: "Failed to find transaction or transactionId does not exists!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Transaction found successfully!",
      data: transaction,
    });
  } catch (error) {
    console.log(
      "Error at getTransactionById in transaction/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get transaction!",
      data: error,
    });
  }
};

/**
 * This controller helps in getting transactions based on userId
 * @access public   role["USER","LOCATION"]
 * @url = GET  /api/v1/transaction/user/:userId
 */
module.exports.getAllTransactionsForUser = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const transaction = await TransactionModel.find({ userId: userId });

    if (!transaction) {
      return response.status(404).json({
        success: false,
        message: "Failed to find transaction or userId does not exists!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Transaction found successfully!",
      data: transaction,
    });
  } catch (error) {
    console.log(
      "Error at getAllTransactionsForUser in transaction/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get transaction for user!",
      data: error,
    });
  }
};

/**
 * This controller helps in getting transactions based on locationId
 * @access public   role["LOCATION"]
 * @url = GET  /api/v1/transaction/location/:locationId
 */
module.exports.getAllTransactionsForLocation = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;
    const transaction = await TransactionModel.find({ locationId: locationId });

    if (!transaction) {
      return response.status(404).json({
        success: false,
        message: "Failed to find transaction or locationId does not exists!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Transaction found successfully!",
      data: transaction,
    });
  } catch (error) {
    console.log(
      "Error at getAllTransactionsForLocation in transaction/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get transaction for location!",
      data: error,
    });
  }
};

/**
 * This controller helps in getting transactions histoy of a user
 * @access public   role["USER"]
 * @url = GET  /api/v1/transaction-history/:userId
 */
module.exports.getAllTransactionsHistoryOfUser = async (
  request,
  response,
  next
) => {
  try {
    const { userId } = request.params;
    let { itemsPerPage, pageNumber } = request.query;

    pageNumber = pageNumber ? pageNumber : 1;
    itemsPerPage = itemsPerPage ? itemsPerPage : 10;
    const skipItems = (pageNumber - 1) * itemsPerPage;

    if (!mongoose.isValidObjectId(userId)) {
      return response.status(400).json({
        success: false,
        message: "Invalid user ID format!",
        data: null,
      });
    }
    const transactionHistory = await TransactionHistoryModel.find({
      userId: new mongoose.Types.ObjectId(userId),
    })
      .skip(skipItems)
      .limit(itemsPerPage)
      .populate("locationId", "name")
      .sort({ createdAt: -1 });

    if (!transactionHistory) {
      return response.status(404).json({
        success: false,
        message: "Failed to find transaction history of the user!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Transaction history found successfully!",
      data: transactionHistory,
    });
  } catch (error) {
    console.log(
      "Error at getAllTransactionsHistoryOfUser in transaction-history/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get transaction history for user!",
      data: error,
    });
  }
};

/**
 * This controller helps in getting transactions histoy of a user/ all user by locationId
 * @access public   role["SUPPLIER"]
 * @url = GET  /api/v1/transaction-history/:locationId/:userId
 */
module.exports.getAllTransactionsHistoryOfUserBySupplier = async (
  request,
  response,
  next
) => {
  try {
    const { userId, locationId } = request.params;
    let transactionHistory;
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      transactionHistory = await TransactionHistoryModel.find({
        locationId: locationId,
        userId: userId,
      })
        .populate("userId", "name phone")
        .sort({ createdAt: -1 });
    } else {
      transactionHistory = await TransactionHistoryModel.find({
        locationId: locationId,
      })
        .populate("userId", "name phone")
        .sort({ createdAt: -1 });
    }

    if (!transactionHistory || transactionHistory.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Failed to find transaction of the user by locationId!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Transaction history found successfully!",
      data: transactionHistory,
    });
  } catch (error) {
    console.log(
      "Error at getAllTransactionsHistoryOfUser in transaction-history/transaction => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get transaction history for user!",
      data: error,
    });
  }
};
