//----------------------------- When payment is successfull-------------------//
/*{txStatus: SUCCESS, orderAmount: 1046.00, paymentMode: Wallet, 
    orderId: 1646899661799, txTime: 2022-03-10 13:38:03, 
    signature: OcYKt834Ybo/rOZjvM5PaylktbMC+dCOwD1Gz5dUHSw=, 
    txMsg: Transaction Successful, type: CashFreeResponse, 
referenceId: 1377450} */

//----------------------------- When payment is unsuccessfull-------------------//
/*{txStatus: FAILED, orderAmount: 1046.00, paymentMode: Wallet, 
    orderId: 1646899852822, txTime: 2022-03-10 13:40:59, 
    signature: fxXYYK3YTAwu8oHyuC3sIg7+dxeTimnL8MYiGdsmbb8=, 
    txMsg: Your transaction has failed., type: CashFreeResponse, 
    referenceId: 1377464} */

//----------------------------- When payment is cancelled-------------------//
/*
{txStatus: CANCELLED, orderId: 1646899908841, type: CashFreeResponse}
*/

const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment-timezone");

const TransactionSchema = new Schema(
  {
    txStatus: {
      type: String,
      required: true,
    },
    cashfreeOrderId: {
      type: String,
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    deliveryBoyId: {
      type: Schema.Types.ObjectId,
      ref: "DeliveryBoy",
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    orderAmount: {
      type: String,
    },
    paymentMode: {
      type: String,
    },
    txTime: {
      type: String,
    },
    signature: {
      type: String,
    },
    txMsg: {
      type: String,
    },
    referenceId: {
      type: String,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Transaction", TransactionSchema);
