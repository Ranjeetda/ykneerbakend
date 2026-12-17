const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const productDescriptionSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productTitle: {
      type: String,
      require: true,
    },
    data: {
      Unit: {
        type: String,
        require: true,
      },
      "Product Description": {
        type: String,
        require: true,
      },
      Features: {
        type: String,
        require: true,
      },
      Disclaimer: {
        type: String,
        require: true,
      },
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

module.exports = mongoose.model("productDescription", productDescriptionSchema);
