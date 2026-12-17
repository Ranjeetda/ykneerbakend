const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment-timezone");

const DeliveryBoySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    countryCode: {
      type: String,
      default: "+91",
    },
    email: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    employerId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER"],
    },
    role: {
      type: String,
      enum: ["EMPLOYEE"],
      default: "EMPLOYEE",
      required: true,
    },

    address: {
      type: String,
      trim: true,
    },

    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    available: {
      type: Boolean,
      default: true,
      required: true,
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
  },
  {
    timestamps: true,
  }
);

require("../validators/deliveryBoy")(DeliveryBoySchema);

module.exports = mongoose.model("DeliveryBoy", DeliveryBoySchema);
