const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ValueOrderSliderSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    rank: {
      type: Number,
      required: true,
    },
    imageLink: {
      type: String,
      required: true,
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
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

module.exports = mongoose.model(
  "ValueOrderSliderImage",
  ValueOrderSliderSchema
);
