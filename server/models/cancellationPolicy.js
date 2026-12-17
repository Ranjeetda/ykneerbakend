const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const cancellationPolicySchema = new Schema(
  {
    heading: {
      type: String,
      require: true,
      default: "Cancellation Policy",
    },
    policy: {
      type: String,
      require: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("cancellationPolicy", cancellationPolicySchema);
