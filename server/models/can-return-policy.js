const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const canReturnPolicySchema = new Schema(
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
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("canReturnPolicy", canReturnPolicySchema);
