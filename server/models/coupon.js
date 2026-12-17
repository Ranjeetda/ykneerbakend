const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const CouponSchema = new Schema(
  {
    couponCode: {
      type: String,
      required: true,
    },
    description:{
      type: String,
    },
    couponType: {
      type: String,
      enum: ["PERCENT", "AMOUNT"],
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    discountPercent: {
      type: Number,
    },
    discountAmount: {
      type: Number,
    },
    maxDiscount: {
      type: Number,
    },
    minOrderAmount: {
      type: Number,
      default: 0,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
    onlyForFirstOrder:{
      type: Boolean,
      default: true, // future --> false
    },
    expiryDate: {
      type: Date,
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

module.exports = mongoose.model("Coupon", CouponSchema);
