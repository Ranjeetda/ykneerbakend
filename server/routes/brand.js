const express = require("express");
const router = express.Router();

const {
    addBrand,
    getBrands
} = require("../controllers/brand/brand");

router.post("/", addBrand)
router.get("/", getBrands)

module.exports = router;