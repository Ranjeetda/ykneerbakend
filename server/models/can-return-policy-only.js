const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const canReturnPolicyNewSchema = new Schema(
  {
    heading: {
      type: String,
      require: true,
      default: "Cans Return Policy",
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

module.exports = mongoose.model("canReturnPolicyNew", canReturnPolicyNewSchema);
