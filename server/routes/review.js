const express = require("express");
const {
  updateReview,
  getReviewById,
  deleteReviewById,
} = require("../controllers/review/review");
const { isAuthorizedUser } = require("../middlewares/authentication/auth");
const router = express.Router();

router.put("/:reviewId", updateReview);
router.get("/:reviewId", getReviewById);
router.delete("/:reviewId", deleteReviewById);

module.exports = router;
