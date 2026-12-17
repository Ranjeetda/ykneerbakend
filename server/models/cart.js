const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const CartSchema = new Schema(
  {
    cartProducts: [
      {
        cartProductId: {
          type: Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        cartProductQty: {
          type: Number,
          required: true,
          default: 1,
        },
        _id: false,
      },
    ],
    isFirstOrder: {
      type: Boolean,
      default: true,
    },
    discountPercentage: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Cart", CartSchema);
