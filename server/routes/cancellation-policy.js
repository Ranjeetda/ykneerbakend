const express = require("express");
const router = express.Router();
const {
  addCancellationPolicy,
  getCancellationpolicy,
} = require("../controllers/cancellation-policy/cancellation-policy");

router.post("/", addCancellationPolicy);
router.get("/get-cancellation-policy", getCancellationpolicy);

module.exports = router;
