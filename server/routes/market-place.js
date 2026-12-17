const express = require("express");
const { getLocationsForRadius } = require("../controllers/market-place");
const router = express.Router();

router.get("/", getLocationsForRadius);

module.exports = router