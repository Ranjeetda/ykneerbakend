const mongoose = require("mongoose");
const moment = require("moment-timezone");
const Schema = mongoose.Schema;

const ProductSchema = new Schema(
  {
    brandName: {
      type: String,
      default: "",
    },
    type: {
      type: String,
      required: true,
    },
    quantityAvailable: {
      type: Number,
      default: 100,
    },
    inStockQuantity: {
      type: Number,
      default: 100,
    },
    bottlesPerPack: {
      type: Number,
    },
    minimumCans: {
      type: Number,
      default: 1,
    },
    qtyInLiters: {
      type: String,
    },
    unitPrice: {
      //unit price is selling price
      type: Number,
      required: true,
    },
    unitCostPrice: {
      // acctual price of the product --> marked price
      type: Number,
      // required: true,
      default: null,
    },
    pHValue: {
      type: String,
      default: "NA",
    },
    waterType: {
      type: String,
      default: "NA",
    },
    currency: {
      type: String,
      default: "INR",
    },
    threshold: {
      type: Number,
    },
    floorDependentCharges: {
      type: Boolean,
      default: false,
    },
    fromFloor: {
      type: Number,
      default: 0,
    },
    isWaterChilled: {
      type: Boolean,
      default: false,
    },
    floorCharges: {
      type: Number,
      default: 0,
    },
    securityMoney: {
      type: Number,
      default: 0,
    },
    isGeneralProduct: {
      type: Boolean,
      default: false,
    },
    isDispenser: {
      type: Boolean,
      default: false,
    },
    isDispenserAutomatic: {
      type: Boolean,
    },
    isInPack: {
      type: Boolean,
      default: false,
    },
    // Average Rating of Product
    rating: {
      type: Number,
      default: 0,
    },
    // Total number of review given
    totalReview: {
      type: Number,
      default: 0,
    },
    imageLink: {
      type: String,
    },
    supplierId: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },
    productCode: {
      type: String,
    },
    mostPopularProduct: {
      type: Boolean,
      default: false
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

require("../validators/product")(ProductSchema);

module.exports = mongoose.model("Product", ProductSchema);
