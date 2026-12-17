const mongoose = require("mongoose");  //asdf4 -new file
const Schema = mongoose.Schema;

const CurrLocationSchema = new Schema(
    {
        latitude: {
            type: String,
            required: true,
        },
        longitude: {
            type: String,
            required: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("CurrLocation", CurrLocationSchema);
