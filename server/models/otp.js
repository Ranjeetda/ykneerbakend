const mongoose = require('mongoose')
const moment = require('moment-timezone')
const Schema = mongoose.Schema

const OtpSchema = new Schema(
  {
    identifier: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      required: true,
    },
    used: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
  },
)
module.exports = mongoose.model('Otp', OtpSchema)
