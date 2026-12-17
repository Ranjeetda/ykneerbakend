const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const securityMoneyReturnSchema = new Schema(
  {
    returnRecordId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      // required: true,
    },
    locationPhone: {
      type: String,
    },
    status: {
      type: String,
      enum: ["PENDING", "CANCELLED", "COMPLETED"],
      default: "PENDING",
    },
    description: {
      type: String,
    },
    type: {
      type: String,
      enum: ["CANS", "SECURITY"],
    },
    deliveryAddress: {
      _id: { type: String, default: "" },
      name: { type: String, default: "" },
      phoneNo: { type: String, default: "" },
      houseNumber: { type: String, trim: true },
      floor: { type: String, trim: true },
      isLiftAvailable: { type: Boolean },
      deliveryFloor: { type: Number },
      landmark: { type: String, trim: true },
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true },
      pincode: { type: Number },
      latitude: {
        type: String,
        required: true,
      },
      longitude: {
        type: String,
        required: true,
      },
      addressType: {
        type: String,
        default: "Others",
        trim: true,
      },
    },
    cans: [
      {
        productId: {
          type: Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        brandName: {
          type: String,
          required: true,
        },
        qtyInLiters: {
          type: Number,
          required: true,
        },
        quantites: {
          type: Number,
          required: true,
        },
        unitPrice: {
          type: Number,
          required: true,
        },
        totalPrice: {
          type: Number,
          required: true,
        },
        type: {
          type: String,
          required: true,
        },
        imageLink: {
          type: String,
          required: true,
        },
      },
    ],
    amount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "SecurityMoneyReturn",
  securityMoneyReturnSchema
);
