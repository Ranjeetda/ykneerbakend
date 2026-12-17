const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const comboOfferSchema = new Schema({
  products: [
    {
      product: {
        type: Schema.Types.ObjectId,
        ref: "Product",
        require: true,
      },
      quantity: {
        type: Number,
        default: 1,
        require: true,
        min: 1,
      },
    },
  ],
  isAvailableForFirstOrder: {
    type: Boolean,
    default: true, // in future make it false
  },
  discount: {
    type: Number,
    require: true,
    min: 1,
    max: 100,
  },
  discountLimit: {
    type: Number,
    require: true,
    min: 1,
  },
  locationId: {
    type: Schema.Types.ObjectId,
    ref: "Location",
    require: true,
  },
});

module.exports = mongoose.model("comboOffer", comboOfferSchema);
