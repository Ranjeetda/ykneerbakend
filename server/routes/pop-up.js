const express = require("express");
const {
  deletePopUpById,
  getUserPopUps,
  deleteUserPopUps,
  getLocationPopUps,
  deleteLocationPopUps,
  getEmployeePopUps,
  deleteEmployeesPopUps,
} = require("../controllers/pop-up/pop-up");

const router = express.Router();

router.delete("/:popUpId", deletePopUpById);

router.get("/user/:userId", getUserPopUps);
router.delete("/user/:userId", deleteUserPopUps);

router.get("/location/:locationId", getLocationPopUps);
router.delete("/location/:locationId", deleteLocationPopUps);

router.get("/employee/:employeeId", getEmployeePopUps);
router.delete("/employee/:employeeId", deleteEmployeesPopUps);

module.exports = router;
