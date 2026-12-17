const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DueSchema = new Schema(
    {
        orderId: {
            type: String
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        amount: {
            type: Number,
            required: true
        },
        origin: {
            type: String,
            enum: ["WALLET", "ORDER"],
            required: true,
        },
        description: {
            type: String
        },
        dueDateTime: {
            type: Date
        },
        paidDateTime: {
            type: Date
        },
        isPaid: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Due", DueSchema);
