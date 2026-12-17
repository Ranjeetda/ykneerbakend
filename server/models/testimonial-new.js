const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const TestimonialNewSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    rank: {
      type: Number,
      required: true,
    },
    profileImgLink: {
      type: String,
      required: true,
    },
    reviewDate: {
      type: String,
      required: true, //put manually(Format- 01/04/2023)
    },
    rating: {
      type: Number,
      required: true,
      default: 5,
    },
    reviewText: {
      type: String,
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

module.exports = mongoose.model("TestimonialNew", TestimonialNewSchema);
