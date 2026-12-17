const express = require("express");
const router = express.Router();

const {
  addValueOrderImage,
  getValueOrderImages,
} = require("../controllers/value-order-slider/value-order-slider");

router.post("/", addValueOrderImage);
router.get("/images", getValueOrderImages);

module.exports = router;