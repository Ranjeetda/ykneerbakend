const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AppReviewSchema = new Schema(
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
    remarks: {
      type: String,
      default: ''
    },
    ratings: {
      type: Number,
      default: 0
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

module.exports = mongoose.model("AppReview", AppReviewSchema);
