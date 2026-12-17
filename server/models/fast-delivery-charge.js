const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const fastDeliveryChargeSchema = new Schema({
  charges: [
    {
      numOfCans: {
        type: Number,
        required: true,
      },
      fastDeliveryCharge: {
        type: Number,
        required: true,
      },
    },
  ],
  locationId: {
    type: Schema.Types.ObjectId,
    ref: "Location",
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("FastDeliveryCharge", fastDeliveryChargeSchema);
