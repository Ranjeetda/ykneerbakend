const express = require("express");
const router = express.Router();
const {
  getIndividualLocationDeliveryBoys,
  getDeliveryBoysById,
  deleteDeliveryBoyById,
  updateStatus,
  getNotificationByEmployeeId,
  getActiveDeliveryBoysOfLocation,
  updateDeliverPartnerDetails,
} = require("../controllers/deliveryBoy/deliveryBoy");

const { isAuthorizedSupplier } = require("../middlewares/authentication/auth");

//router.put("/updateDeliveryPartnerDetails", updateDeliverPartnerDetails);
router.put("/", updateDeliverPartnerDetails);

//router.patch("/:employeeId", updateStatus);
router.put("/:employeeId/status", updateStatus);

//router.get("/locations/:locationId", getIndividualLocationDeliveryBoys);
router.get("/location/:locationId", getIndividualLocationDeliveryBoys);

router.get("/:employeeId", getDeliveryBoysById);
router.get("/:employeeId/notifications", getNotificationByEmployeeId);

//router.get("/locations/:locationId/available", getActiveDeliveryBoysOfLocation);
router.get("/locations/:locationId/available", getActiveDeliveryBoysOfLocation);

router.delete("/:employeeId", deleteDeliveryBoyById);

module.exports = router;
