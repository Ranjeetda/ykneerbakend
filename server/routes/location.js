const express = require("express");
const router = express.Router();

const {
  getLocationById,
  notifyNextSlotOpening,
  updateLocationDetails,
  updateSlotDetails,
  getNotificationByLocationId,
  updateLocationFinanceDetails,
  updateDeliveryBoyOfLocationDetails,
  getLatLongDetails, //qwerty
  getActiveSlotsByLocationId,
  getAllSlotsByLocationId,
  deleteSlotByLocationId,
  getAllLocation,
} = require("../controllers/location/location");
const { isAuthorizedSupplier } = require("../middlewares/authentication/auth");


router.get("/get-all-locations", getAllLocation);

router.get("/allLocations", getLatLongDetails); //qwerty

router.put("/:locationId", updateLocationDetails);
router.put("/:locationId/updateSlot/:slotId", updateSlotDetails);
router.put("/:locationId/finance", updateLocationFinanceDetails);
router.get("/:locationId/next-slot", notifyNextSlotOpening);
// router.get("/:locationId/next-slot", notifyNextSlotOpening);
router.get("/:locationId", getLocationById);
router.get("/:locationId/notifications", getNotificationByLocationId);
router.get("/:locationId/getSlots", getActiveSlotsByLocationId);
router.get("/:locationId/getAllSlots", getAllSlotsByLocationId);
router.delete("/:locationId/deleteSlot", deleteSlotByLocationId);
/*router.put(
  "/:locationId/deliveryBoy/:deliveryBoyId",
  updateDeliveryBoyOfLocationDetails
);*/
router.put(
  "/:locationId/employee/:employeeId",
  updateDeliveryBoyOfLocationDetails
);


module.exports = router;
