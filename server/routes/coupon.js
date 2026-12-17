const express = require("express");
const {
  addCoupon,
  getCoupon,
  getAllCouponsOfUser,
  rechargeWalletCoupon,
  getWalletDiscountCoupon,
  applyRechargeWalletCoupon
} = require("../controllers/coupon/coupon");
const router = express.Router();

//order discount coupons route
router.post("/", addCoupon);
router.post("/:userId/applyCoupon", getCoupon);
router.get("/:userId/getAllCoupons", getAllCouponsOfUser);

//add money to wallet discount coupons
router.post("/recharge-wallet-coupon", rechargeWalletCoupon);
router.get("/fetch-wallet-coupon", getWalletDiscountCoupon);
router.post("/apply-wallet-coupon", applyRechargeWalletCoupon);


module.exports = router;
