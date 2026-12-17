const express = require("express");
const {
  addUpdate,
  getAppUpdate,
} = require("../controllers/app-update/app-update");

const router = express.Router();

router.post("/", addUpdate);
router.get("/", getAppUpdate);

module.exports = router;
