const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment-timezone");

const transactionHistoryPageSchema = new Schema(
  {
    amount: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      require: true,
    },
    transactionAction: {
      type: String,
      enum: ["DEBIT", "CREDIT", "UPDATED"],
    },
    type: {
      type: String,
      enum: ["COD", "UPI", "WALLET", "ONLINE"],
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      default: null,
    },
    link: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "transactionHistoryPage",
  transactionHistoryPageSchema
);
