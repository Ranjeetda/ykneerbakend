const express = require("express");
const { addProductReview, getProductReview, editProductReview, deleteProductReview } = require("../controllers/productReview/productReview");
const { isAuthorizedUser } = require("../middlewares/authentication/auth");


const router = express.Router();

router.post("/add/:productId",isAuthorizedUser, addProductReview);
router.get("/product/:productId", getProductReview);
router.put("/edit/:reviewId", editProductReview);
router.delete("/delete/:reviewId", deleteProductReview);

module.exports = router;