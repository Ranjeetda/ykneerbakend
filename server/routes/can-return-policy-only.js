const express = require("express");
const router = express.Router();
const {
    addCansReturnPolicyOnly,
    getCansReturnPolicyOnly,
} = require("../controllers/cans-return-policy-only/cans-return-policy-only");

router.post("/add-can-return-policy", addCansReturnPolicyOnly);
router.get("/get-can-return-policy", getCansReturnPolicyOnly);

module.exports = router;
