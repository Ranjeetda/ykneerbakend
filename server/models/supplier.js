const mongoose = require("mongoose");
const moment = require("moment-timezone");
const Schema = mongoose.Schema;

const SupplierSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
    },
    phone: {
      type: String,
      required: true,
    },
    countryCode: {
      type: String,
      default: "+91",
    },
    role: {
      type: String,
      enum: ["SUPPLIER"],
      default: "SUPPLIER",
      required: true,
    },

    officeAddesss: {
      officeNumber: { type: String },
      floor: { type: String },
      landmark: { type: String },
      street: { type: String },
      city: { type: String },
      state: { type: String },
      pincode: { type: Number },
      country: { type: String },
    },
    // aadhar: { type: String, default: "" },
    // panNumber: { type: String, default: "" },
    // panName: { type: String, default: "" },
    // gstinNumber: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

require("../validators/supplier")(SupplierSchema);

module.exports = mongoose.model("Supplier", SupplierSchema);
