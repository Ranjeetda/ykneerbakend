const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SecurityMoneyAndcanReturnPolicySchema = new Schema(
  {
    heading: {
      type: String,
      require: true,
      default: "Security Money and Cans Return Policy",
    },
    policy: {
      type: String,
      require: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      default:""
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "SecurityMoneyAndcanReturnPolicy",
  SecurityMoneyAndcanReturnPolicySchema
);
