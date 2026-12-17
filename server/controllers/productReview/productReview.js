const ProductReview = require('../../models/productReview');
const Order = require('../../models/order');
const Product = require('../../models/product')
/**
 * This controller adds a new product review.
 * @access    public  ["USER"]
 * @url       POST    api/v1/productReview/add/:productId
 */
exports.addProductReview = async (req, res) => {
    try {
        const { description, rating, orderId } = req.body;
        const { productId } = req.params;

        //check if rating is null or empty
        if (!rating) {
            return res.status(404).json({ success: false, error: 'Rating is required !' });
        }

        // Check if the order exists
        const order = await Order.findOne({ _id: orderId });
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }
        // check of review submitted
        const reviewExist = await ProductReview.findOne({ product: productId, order: orderId });
        if (reviewExist !== null) {
            return res.status(404).json({ success: false, error: 'Review already submitted' });
        }

        // Check if the product exists
        const productExists = await Product.findOne({ _id: productId });
        if (!productExists) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }
        productExists.rating = (productExists.rating * productExists.totalReview + rating) / (productExists.totalReview + 1);
        productExists.totalReview = +1;
        await productExists.save();

        // Create a new review
        const newReview = new ProductReview({
            product: productId,
            user: req.user._id,
            order: orderId,
            description: description,
            rating: rating,
        });

        // Save the review
        const savedReview = await newReview.save();
        order.reviewId = savedReview._id;
        await order.save();

        res.status(200).json({ success: true, savedReview });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

/**
 * This controller gets all the reviews for a particular product with user information.
 * @access    public  ["USER","SUPPLIER"]
 * @url       GET     api/v1/productReview/product/:productId
 */
exports.getProductReview = async (req, res) => {
    try {
        const productId = req.params.productId;
        const pageNumber = parseInt(req.query.pageNumber) || 1;
        const itemsPerPage = parseInt(req.query.itemsPerPage) || 10;

        const totalReviews = await ProductReview.countDocuments({ product: productId });

        const totalPages = Math.ceil(totalReviews / itemsPerPage);

        // Find product reviews for the given productId
        const reviews = await ProductReview.find({ product: productId })
            .select("-order")
            .select("-product")
            .populate({
                path: 'user',
                select: 'name', // Only select name and _id from user
            })
            .skip((pageNumber - 1) * itemsPerPage)
            .limit(itemsPerPage)
            .exec();

        return res.status(200).json({
            success: true,
            data: {
                reviews: reviews,
                totalPages: totalPages,
                currentPage: pageNumber,
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

/**
 * This controller edits an existing product review.
 * @access    public  ["USER","SUPPLIER"]
 * @url       PUT     api/v1/productReview/edit/:reviewId
 */
exports.editProductReview = async (req, res) => {
    try {
        const reviewId = req.params.reviewId;
        const { description, rating } = req.body;
        //check if rating is null or empty
        if (!rating) {
            return res.status(404).json({ success: false, error: 'Rating is required !' });
        }

        //check if description is null or empty
        if (!description) {
            return res.status(404).json({ success: false, error: 'Description is required' });
        }

        const updatedReview = await ProductReview.findByIdAndUpdate(
            reviewId,
            { description: description, rating: rating },
            { new: true }
        );
        return res.status(200).json({ success: true, updatedReview });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

/**
 * This controller deletes an existing product review.
 * @access    public  ["USER","SUPPLIER"]
 * @url       DELETE  api/v1/productReview/delete/:reviewId
 */
exports.deleteProductReview = async (req, res) => {
    try {
        const reviewId = req.params.reviewId;
        const review = await ProductReview.findById(reviewId);
        if (review == null) {
            return res.status(404).json({ success: false, message: 'Review not found' });
        }
        // Check if the order exists
        // const order = await Order.findOne({ _id: review.order });
        // if (!order) {
        //     return res.status(404).json({ success: false, error: 'Order not found' });
        // }
        // order.reviewId = null;
        // await order.save();

        // Check if the product exists
        const productExists = await Product.findOne({ _d: review.product });
        if (!productExists) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }
        if (productExists.totalReview > 1) {
            productExists.rating = (productExists.rating * productExists.totalReview - review.rating) / (productExists.totalReview - 1);
            productExists.totalReview -= 1;
        } else if (productExists.totalReview === 1) {
            productExists.rating = 0;
            productExists.totalReview -= 1;
        }
        await productExists.save();

        await ProductReview.deleteOne({ _id: reviewId })

        return res.status(200).json({ success: true, message: 'Review deleted successfully' });
    } catch (error) {
        console.error(error.message);
        return res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};
