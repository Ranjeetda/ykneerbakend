const express = require("express");

const router = express.Router();

const {
  getUserById,
  getAllUsers,
  getUsersForLocation,
  updateUserById,
  addUserToLocation,
  sendOtpToNewUserNumber,
  verifyNewUserNumber,
  getNotificationByUserId,
  sendOTPForRegisterUser,
  updateUserEngagedCans,
  sendOtpToNewUserEmail,
  verifyNewUserEmail,
  updateUserPassword,
  addAddressToUser,
  removeUserAddress,
  forgotPasswordUpdatePassword,
  updateUserWalletBalance,
  getTotalCoins, //asdf
  getReferralCode, //asdf
  ConvertCoinToWallet, //asdf
  previousPincodesAddByUserId,
  searchUsersByNameAndPhNo,
  UpdateTypesOfCanWithUserId,
  updateUserAddress,
  addMoneyToUserWallet,
  sendNotificationsToUsers,
  userRevenueDaily,
  userRevenueMonthly,
  userRevenueYearly,
} = require("../controllers/user/user");

const { isAuthorizedLocation } = require("../middlewares/authentication/auth");
const { isAuthorizedUser } = require("../middlewares/authentication/auth");
const { checkStatus } = require("../middlewares/phonepay/paymentStatus");
const { updateUserWalletBalanceApi } = require("../controllers/payment/PhonePay/walletPayment");

router.put("/:userId/convert", ConvertCoinToWallet); //asdf
router.get("/:userId/getCoins", getTotalCoins); //asdf
router.get("/:userId/referralCode", getReferralCode); //asdf

router.post("/sendOTPForRegistration", sendOTPForRegisterUser);
// router.post("/register/send-otp", sendOTPForRegisterUser);
router.get("/:userId", getUserById);
router.get("/", getAllUsers);
router.get("/locations/:locationId", getUsersForLocation); // this one is giving error on being uncommented
router.put("/forgot-password/change-password", forgotPasswordUpdatePassword);
// router.put("/:userId", isAuthorizedUser, updateUserById);
router.put("/:userId/change-password", updateUserPassword);
router.post("/add-location", addUserToLocation);
// router.post("/locations", addUserToLocation);

router.post("/change-phone", sendOtpToNewUserNumber);
router.post("/change-phone/verify", verifyNewUserNumber);

router.post("/change-email", sendOtpToNewUserEmail);
router.post("/change-email/verify", verifyNewUserEmail);

router.put("/:userId/add-address", addAddressToUser);
// router.put("/:userId/addresses", addAddressToUser);

router.put("/:userId/address/:addressIindex", removeUserAddress);
// router.put("/:userId/addresses/:addressId", removeUserAddress);

router.put("/:userId/update-address/:addressId/:index", updateUserAddress);

router.put("/:userId", updateUserById);

router.put("/:userId/cans-engaged", updateUserEngagedCans);
// router.put("/:userId/engaged-cans", updateUserEngagedCans);

router.put("/:userId/wallet", updateUserWalletBalance);

router.put("/:userId/add-pincodes", previousPincodesAddByUserId);

router.get("/:userId", getUserById);
router.get("/", getAllUsers);
router.get("/locations/:locationId", getUsersForLocation);
router.get("/:userId/notifications", getNotificationByUserId);

router.get("/locations/search/:locationId", searchUsersByNameAndPhNo);

router.put("/:userId/updatesCans", UpdateTypesOfCanWithUserId);

router.put("/:userId/add-wallet-money", addMoneyToUserWallet);

router.post("/send-noti", sendNotificationsToUsers);

router.post("/wallet/phonePay/:orderId", checkStatus, updateUserWalletBalanceApi);

router.post("/:userId/user/daily-details", userRevenueDaily);

router.post("/:userId/user/monthly-details", userRevenueMonthly);

router.post("/:userId/user/yearly-details", userRevenueYearly);

module.exports = router;
