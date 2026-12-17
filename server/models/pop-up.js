const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PopUp = new Schema(
  {
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    entityType: {
      type: String,
      enum: ["USER", "LOCATION", "EMPLOYEE"],
      required: true,
    },
    title: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    popUpType: {
      type: String,
      enum: ["TRANSACTION", "RATING", "USER-INVITATION"],
    },
    imageLink: {
      type: String,
    },
    locationCode: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PopUp", PopUp);
