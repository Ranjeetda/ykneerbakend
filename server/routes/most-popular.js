const express = require("express");
const router = express.Router();

const {
    addMostPopularProduct,
    getMostPopularProduct,
    updateMostPopularProduct
} = require("../controllers/most-popular/most-popular");

router.post("/", addMostPopularProduct);
router.get("/products", getMostPopularProduct);
router.put("/product", updateMostPopularProduct)

module.exports = router;

