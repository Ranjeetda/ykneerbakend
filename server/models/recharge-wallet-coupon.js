const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const RechargeWalletCouponSchema = new Schema(
  {
    couponName: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
    },
    getExtraMoney: {
      type: Number,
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

module.exports = mongoose.model("RechargeWalletCoupon", RechargeWalletCouponSchema);
