const mongoose = require('mongoose')
const moment = require('moment')
moment.tz.setDefault('Asia/Kolkata')
const Schema = mongoose.Schema

const ImageSchema = new Schema(
  {
    productCode: {
      type: String,
      required: true,
      unique: true,
    },

    imageLink: {
      type: String,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
)
module.exports = mongoose.model('Image', ImageSchema)
