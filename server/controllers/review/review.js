const ReviewModel = require("../../models/review");
const OrderModal = require("../../models/order");
const ProductModel = require("../../models/product");
const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");
const NotificationMessage = require("../../services/push-notification/notification-message");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const { MIN_RATING } = require("../../configs/config");
/**
 *  This controller allows users to give a review for their orders
 * @access public role["USER"]
 * @url POST  /api/v1/review/:reviewId
 */
module.exports.updateReview = async (request, response, next) => {
  try {
    const { reviewId } = request.params;
    const { remarks, improvements, rating } = request.body;

    const updateReview = await ReviewModel.findOneAndUpdate(
      { _id: reviewId },
      {
        $set: {
          remarks: remarks,
          improvements: improvements,
          rating: rating,
        },
      },
      {
        new: true,
      }
    );
    if (!updateReview) {
      return response.status(500).json({
        success: false,
        message: "Failed to add review!",
        data: null,
      });
    }

    // adding created review to respective order

    /*  //Calculate product rating
    const reviewsByProductId = await ReviewModel.find({ productId: productId });
    //calculate avg on those ratings
    const totalRating = reviewsByProductId.reduce((acc, { rating }) => {
      return acc + rating;
    }, 0);
    const avgRating = totalRating / reviewsByProductId.length;

    // update product rating
    const updatedProduct = await ProductModel.findOneAndUpdate(
      { _id: productId },
      { $set: { rating: avgRating } }
    );

    if (!updatedProduct) {
      return response.status(200).json({
        success: false,
        message: "Review created but failed to update the product collection!",
        data: null,
      });
    }*/

    //send notification if low rating
    if (rating < MIN_RATING && rating !== 0) {
      const supplierLowRatingNotification = new NotificationMessage(
        "Bad review",
        `Oops! Your store has received a low rating. LOOK URGENTLY at improving service`
      );
      const location = await LocationModel.findOne({
        _id: updateReview.locationId,
      }).select("firebaseToken");

      //add notitfication for user
      await NotificationModel.create({
        title: supplierLowRatingNotification.title,
        body: supplierLowRatingNotification.body,
        notificationType: notificationType.LOCATION,
        identifier: location._id,
      });

      await sendNotificationToMultiple(
        location.firebaseToken,
        supplierLowRatingNotification
      );
    }

    // returning created review
    return response.status(201).json({
      success: true,
      message: "Reviewed added successfully!",
      data: updateReview,
    });
  } catch (error) {
    console.log("Error in addReview at review/review => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add review.",
      data: null,
    });
  }
};

/**
 * This controller gets individual review by Id
 * @access public , role["USER","EMPLOYEE","LOCATION"]
 * @url GET /api/v1/review/:reviewId
 */
module.exports.getReviewById = async (request, response, next) => {
  try {
    const { reviewId } = request.params;

    // fetching review and returning it
    const fetchedReview = await ReviewModel.findOne({
      _id: reviewId,
      isDeleted: false,
    });

    if (!fetchedReview) {
      return response.status(404).json({
        success: false,
        message: "Failed to find the review or review does not exists!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Review found successfully!",
      data: fetchedReview,
    });
  } catch (error) {
    console.log("Error in getReviewById at review/review => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get reviews!",
      data: null,
    });
  }
};

exports.deleteReviewById = async (request, response) => {
  const { reviewId } = request.params;

  try {
    const deletedReview = await ReviewModel.findOneAndUpdate(
      {
        _id: reviewId,
      },
      {
        isDeleted: true,
      }
    );

    if (!deletedReview)
      return response.status(404).json({
        success: false,
        message: "The review doesnt exist ",
        data: null,
      });

    return response.status(200).json({
      success: false,
      message: "Review deleted succesfully",
      data: null,
    });
  } catch (err) {
    console.log(err);
    return response.status(500).json({
      success: false,
      message: `Internal Server Error ${err}`,
      data: null,
    });
  }
};
