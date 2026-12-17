const express = require("express");
const router = express.Router();
const {
  addSecurityMoneyAndCanReturnPolicy,
  getSecurityMoneyAndCanReturnPolicy,
} = require("../controllers/securitymoney-cans-return-policy/securitymoney-cans-return-policy");

router.post(
  "/:locationId/add-securiry-cans-return-policy",
  addSecurityMoneyAndCanReturnPolicy
);
router.post(
  "/:locationId/get-securiry-cans-return-policy",
  getSecurityMoneyAndCanReturnPolicy
);

module.exports = router;
