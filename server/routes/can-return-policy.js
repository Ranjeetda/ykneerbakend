const express = require("express");
const router = express.Router();
const {
  addCanReturnPolicy,
  getCanReturnPolicy,
} = require("../controllers/can-return-policy/can-return-policy");

router.post("/", addCanReturnPolicy);
router.get("/get-can-return-policy", getCanReturnPolicy);

module.exports = router;
