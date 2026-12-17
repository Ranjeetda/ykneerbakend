const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PaymentMethodSchema = new Schema(
  {
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },
    paymentTypes: {
      type: [String],
      default: "COD",
    },
    selectedPaymentTypes: {
      type: String,
      default: "COD",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("PaymentMethods", PaymentMethodSchema);
