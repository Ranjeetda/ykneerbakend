const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const FloorChargeSchema = new Schema(
  {
    startFloor: {
      type: Number,
      default: 3,
    },
    floorCharge: {
      type: Number,
      default: 3,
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

module.exports = mongoose.model("FloorCharge", FloorChargeSchema);
