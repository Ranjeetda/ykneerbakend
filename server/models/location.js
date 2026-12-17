const mongoose = require("mongoose");
const moment = require("moment-timezone");
const Schema = mongoose.Schema;

const LocationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    customerCare: {
      type: String,
      default: "01169261689",
    },
    countryCode: {
      type: String,
      default: "+91",
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    locationCode: {
      type: String,
    },
    deliveredRadius: {
      type: Number,
      default: 0,
    },
    role: {
      type: String,
      enum: ["LOCATION"],
      default: "LOCATION",
      required: true,
    },
    qrCodeLink: {
      type: String,
    },
    password: {
      type: String,
      select: false,
      required: true,
    },
    fastDeliveryCharges: {
      type: Number,
      default: 0,
    },
    address: {
      officeNumber: { type: String, trim: true },
      floor: { type: String, trim: true },
      landmark: { type: String, trim: true },
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true },
      pincode: { type: Number },
    },
    status: {
      type: String,
      enum: ["AVAILABLE", "UNAVAILABLE"],
      default: "AVAILABLE",
    },
    slots: [
      {
        slotName: {
          type: String,
        },
        startTime: {
          type: String,
          required: true,
        },
        endTime: {
          type: String,
          required: true,
        },
        isActive: {
          type: Boolean,
          default: true,
        },
      },
    ],
    latitude: {
      type: String,
      required: true,
    },
    longitude: {
      type: String,
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    locationFirstOrderOffer: {
      type: Boolean,
      deafult: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    firebaseToken: [
      {
        type: String,
      },
    ],
    // NEW FIELD: sessionVersion for managing device logout
    sessionVersion: {
      type: Number,
      default: 1, // Default session version starts from 1
    },
  },
  {
    timestamps: true,
  }
);

require("../validators/location")(LocationSchema);

module.exports = mongoose.model("Location", LocationSchema);
