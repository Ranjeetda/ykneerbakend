const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ContactUsSchema = new Schema(
  {
    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
      deafult: "633950dedbe5289053dbff83",
    },
    customerCare: {
      type: String,
      deafult: "+919319997116",
    },
    email: {
      type: String,
      default: "contact@yatiken.com",
    },
    companyName: {
      type: String,
      default: "YkNeer Private Limited",
    },
    address: {
      type: String,
      default: "K-1801, Ajnara Daffodil, Sector 137, Noida, Uttar Pradesh 201305",
    },
    latitude: {
      type: String,
      default: "28.5069706",
    },
    longitude: {
      type: String,
      default: "77.4081911",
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

module.exports = mongoose.model("ContactUs", ContactUsSchema);
