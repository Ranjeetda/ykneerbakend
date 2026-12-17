const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment-timezone");

const UserSchema = new Schema(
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
    password: {
      type: String,
      // select: false,
      // required: true,
    },

    dob: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER"],
    },
    currentLocation: {
      type: Schema.Types.ObjectId,
      ref: "Location",
    },
    previousLocation: [
      {
        type: Schema.Types.ObjectId,
        ref: "Location",
      },
    ],
    cart: {
      type: Schema.Types.ObjectId,
      ref: "Cart",
    },
    countryCode: {
      type: String,
      default: "+91",
    },
    emptyCans: {
      type: Number,
      default: 0,
    },
    cans: {
      type: [
        {
          product: {
            type: Schema.Types.ObjectId,
            ref: "Product",
          },
          typeOfCan: {
            type: String,
          },
          quantity: {
            type: Number,
          },
        },
      ],
      default: [],
    },
    wallet: {
      type: Number,
      required: true,
      default: 0, //asdf
    },
    securityMoneyApplicable: {
      type: Boolean,
      default: true,
    },
    secureProducts: [
      {
        product: {
          type: Schema.Types.ObjectId,
          ref: "Product",
        },
        numOfCans: {
          type: Number,
          default: 0,
        },
        amount: {
          type: Number,
          default: 0,
        },
      },
    ],
    securityMoneyPaid: {
      type: Number,
      default: 0,
    },
    securityMoneyReturned: {
      amount: {
        type: Number,
        default: 0,
      },
      date: {
        type: Date,
      },
    },
    coin: {
      type: Number,
      default: 100,
    },
    usedCouponCode: {
      type: Boolean,
      default: false,
    },
    //asdf
    role: {
      type: String,
      enum: ["USER"],
      default: "USER",
      required: true,
    },
    addresses: [
      {
        _id: { type: Schema.Types.ObjectId },
        name: { type: String, trim: true },
        phoneNo: { type: String, trim: true },
        houseNumber: { type: String, trim: true },
        floor: { type: String, trim: true },
        isLiftAvailable: { type: Boolean },
        deliveryFloor: { type: Number },
        landmark: { type: String, trim: true },
        street: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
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
    ],

    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    referredBy: {
      type: {
        userId: {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
        referralCode: {
          type: String,
        },
      },
      default: {}, // Set the default value as an empty object
    },
    firebaseToken: [
      {
        type: String,
      },
    ],
    previousPincodes: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

//require("../validators/user")(UserSchema);

module.exports = mongoose.model("User", UserSchema);
