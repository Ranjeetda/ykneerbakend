const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const moment = require("moment-timezone");

const OrderSchema = new Schema(
  {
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
    isFirst: {
      //// added to get securityMoney for firstOrder in OrderSummary table
      type: Boolean,
      default: false,
    },
    customerCare: {
      type: String,
      default: "01169261689",
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    products: [
      {
        productId: {
          type: Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        productQty: {
          type: Number,
          required: true,
          default: 1,
        },

        unitPrice: {
          type: Number,
          required: true,
        },
        totalPrice: {
          type: Number,
          required: true,
        },
        floorCharges: {
          type: Number,
          default: 0,
        },
        _id: false,
      },
    ],
    walletMoneyUsed: {
      type: Number,
      default: 0,
    },
    orderId: {
      type: String,
      required: true,
    },
    orderDateAndTime: {
      type: Date,
    },
    totalProductQuantity: {
      type: Number,
      required: true,
    },
    cansForThisOrder: {
      type: Number,
      default: 0,
    },
    slot: {
      type: String,
    },
    timeslotStart: {
      type: String,
      required: true,
    },
    timeslotEnd: {
      type: String,
      required: true,
    },
    cansReturned: {
      type: Number,
    },
    cashReceived: {
      type: Number,
    },
    status: {
      type: String,
      enum: ["RECEIVED", "ASSIGNED", "DELIVERED", "POSTPONED", "CANCELLED"],
      default: "RECEIVED",
    },
    fastDeliveryCharges: {
      type: Number,
      default: 0,
    },
    floorCharges: {
      type: Number,
      default: 0,
    },
    deliveryFloor: {
      type: Number,
      default: null,
    },
    paymentAmount: {
      type: Number,
      required: true,
    },
    finalPaymentAmount: {
      type: Number,
      required: false,
    },
    currency: {
      type: String,
      default: "INR",
    },
    orderAmount: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    paymentType: {
      type: String,
      enum: ["COD", "UPI", "WALLET", "COUPON", "CASHBACK"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "COMPLETED", "FAILED"],
      required: true,
    },
    reviewId: {
      type: Schema.Types.ObjectId,
      ref: "Review",
      default: null,
    },
    deliveryTime: {
      type: Date,
    },
    urgency: {
      type: String,
      enum: ["URGENT", "STANDARD"],
      default: "STANDARD",
    },
    instraction: {
      type: String,
      default: "",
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
    atDoor: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    createdAt: {
      type: Date,
      default: moment().format(),
    },
    cancellationReason: {
      type: String,
      default: "",
    },
    cancellationComments: {
      type: String,
      default: "",
    },
    cancelledBy: {
      type: String,
      default: "",
    },
    securityMoney: {
      type: Number,
      default: 0,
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
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);
module.exports = mongoose.model("Order", OrderSchema);
