const express = require("express");
const router = express.Router();

const {
    addImage,
    getImages
} = require("../controllers/slider/slider");

router.post("/", addImage)
router.get("/images", getImages)

module.exports = router;