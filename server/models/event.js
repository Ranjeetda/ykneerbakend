const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const EventSchema = new Schema(
    {
        title: {
            type: String,
            default: "",
        },
        description: {
            type: String,
            default: "",
        },
        eventCode: {
            type: String,
            required: true
        },
        eventType: {
            type: String,
            enum: ["WALLET", "ORDER"],
        },
        rewardType: {
            type: String,
            enum: ["BALANCE", "POINT"],
        },
        rewardAmount: {
            type: Number,
            default: 0
        },
        orderAmount: {
            type: Number,
            default: 0
        },
        imageLink: {
            type: String,
        },
        startDateTime: {
            type: Date
        },
        endDateTime: {
            type: Date
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Event", EventSchema);
