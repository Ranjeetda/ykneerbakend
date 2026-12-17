const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const TempWalletSchema = new Schema(
    {
        orderId: {
            type: String,
            required: true
        },
        userId: {
            type: Schema.Types.ObjectId,
            required: true
        },
        orderAmount: {
            type: Number,
            required: true
        },
        cashBack: {
            type: Number,
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("TempWallet", TempWalletSchema);
