const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const BrandSchema = new Schema(
    {
        name: {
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

module.exports = mongoose.model("Brand", BrandSchema);
