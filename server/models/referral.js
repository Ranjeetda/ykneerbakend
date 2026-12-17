const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const referralSchema = new Schema({
  referralCode: {
    type: String,
    required: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  referrals: {
    type: Number,
    default: 5,
  },
});

module.exports = mongoose.model("Referral", referralSchema);
