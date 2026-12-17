const express = require("express");
const router = express.Router();

const {
  userRegister,
  userLogin,
  userForgotPassword,
  verifyUserOtp,
  updateUserPassword,
  userLogout,
  isReferralCodeExist //asdf2
} = require("../controllers/authentication/user");
const {
  employeeRegister,
  employeeLogin,
  verifyEmployeeOtp,
  employeeForgotPassword,
  updateEmployeePassword,
  employeeLogout,
} = require("../controllers/authentication/deliveryBoy");
const {
  locationRegister,
  locationLogin,
  verifyLocationOtp,
  locationForgotPassword,
  sendUpdatePhoneOTP,
  verifyUpdatePhoneOTP,
  updateLocationPassword,
  locationLogout,
  sendVerifyPhoneOtp,
  fetchLocationData,
  logoutAllUsers
} = require("../controllers/authentication/location");
const { isAuthorizedSupplier } = require("../middlewares/authentication/auth");

// user routes
router.post("/users/register", userRegister);
router.post("/users/login", userLogin);
router.post("/users/forgot-password", userForgotPassword);
router.post("/users/forgot-password/verify", verifyUserOtp);
router.put("/users/:userId/update-password", updateUserPassword);
router.put("/users/:userId/logout", userLogout);
router.post("/checkReferral",isReferralCodeExist);//asdf2

// employee(deliveryBoy) routes
router.post("/employees/register", employeeRegister);
router.post("/employees/login", employeeLogin);
router.post("/employees/forgot-password", employeeForgotPassword);
router.post("/employees/forgot-password/verify", verifyEmployeeOtp);
router.put("/employees/:employeeId/update-password", updateEmployeePassword);
router.put("/employees/:employeeId/logout", employeeLogout);

// location routes
router.post("/locations/register", locationRegister);
router.post("/locations/login", locationLogin);
router.post("/locations/forgot-password", locationForgotPassword);
router.post("/locations/forgot-password/verify", verifyLocationOtp);
router.post("//send-phone-update-otp", sendUpdatePhoneOTP);
router.get("/locations/:locationId/fetch-location-details", fetchLocationData);
// router.post("/locations/:locationId/phone-update", sendUpdatePhoneOTP);
router.put(
  "/locations/:locationId/verify-phone-update-otp",
  verifyUpdatePhoneOTP
);
// router.put(
//   "/locations/:locationId/verify-phone-update",
//   verifyUpdatePhoneOTP
// );
router.put("/locations/update-password", updateLocationPassword);
router.put("/locations/:locationId/logout", locationLogout);
router.post("/locations/verify-location", sendVerifyPhoneOtp);

router.post("/logout-all", logoutAllUsers);

module.exports = router;
