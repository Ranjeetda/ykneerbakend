const express = require("express");
const router = express.Router();
const OtpLessController = require("../controllers/otpless/otpless");

router.post("/getUserDetails", OtpLessController.otplessUserData);

module.exports = router;
