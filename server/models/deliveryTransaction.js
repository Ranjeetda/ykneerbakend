const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DeliveryTransactionSchema = new Schema(
    {
        orderId: {
            type: Schema.Types.ObjectId,
            required: true
        },
        userId: {
            type: Schema.Types.ObjectId,
            required: true
        },
        transactionId: {
            type: String,
            unique: true,
            required: true
        },
        emptyCans: {
            type: Number,
            default: 0
        },
        cashCollected: {
            type: Number,
            required: true
        },
        deliveryFloor: {
            type: Number,
        },
        isLiftAvailable: {
            type: Boolean,
        },
        finalPaymentAmount: {
            type: Number,
            required: true
        },
        floorCharges: {
            type: Number
        },
        status: {
            type: String,
            enum: ["PENDING", "SUCCESS"],
            default: "PENDING"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("DeliveryTransactionModel", DeliveryTransactionSchema);
