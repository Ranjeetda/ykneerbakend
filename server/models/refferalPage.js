const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const refferalPageSchema = new Schema(
  {
    successfullRefferalCoins: {
      type: Number,
      required: true,
    },
    refferalCoinExchnageQuantity: {
      type: Number,
      require: true,
    },
    refferalCoinExchnagePrice: {
      type: Number,
      require: true,
    },
    refferalOfferImg: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("RefferalPage", refferalPageSchema);
