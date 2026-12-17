const express = require("express");
const router = express.Router();
const {
  addProductDescription,
  getProductDescription,
} = require("../controllers/product-description/product-description");

router.post("/:productId", addProductDescription);
router.get("/:productId/product-description", getProductDescription);

module.exports = router;
