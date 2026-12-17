const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ProductReviewSchema = new Schema(
    {
        product: {
            type: Schema.Types.ObjectId,
            ref: 'Product', // Reference to the Product model
            required: true,
        },
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User', // Reference to the User model
            required: true,
        },
        order: {
            type: Schema.Types.ObjectId,
            ref: 'Order', // Reference to the Order model
            required: true,
            unique: true
        },
        description: {
            type: String,
            default: ''
        },
        rating: {
            type: Number,
            required: true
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

module.exports = mongoose.model("ProductReview", ProductReviewSchema);
