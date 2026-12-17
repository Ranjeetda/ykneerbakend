const express = require("express");
const router = express.Router();

const {
  createComboOffer,
  checkComboOffer,
  updateComboOffer,
} = require("../controllers/combo-offer/combo-offer");

router.post("/:locationId/create-combo-offer", createComboOffer);
router.get("/:locationId/:userId/check-combo-offer", checkComboOffer);
router.put("/:comboOfferId", updateComboOffer);

module.exports = router;
