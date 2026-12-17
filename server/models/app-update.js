const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AppUpdateSchema = new Schema(
  {
    name: {
      type: String,
      enum: ["CUSTOMER", "SUPPLIER", "EMPLOYEE"],
      required: true,
    },
    isNecessary: {
      type: Boolean,
      default: true,
    },
    latestVersion: {
      type: String,
      required: true,
    },
    necessaryVersion: {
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

module.exports = mongoose.model("AppUpdate", AppUpdateSchema);
