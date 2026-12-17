const express = require("express");
const {
  initiatePayment,
  verifyPayment,
} = require("../controllers/payment/payment");

// const { initiatePayment, verifyPayment } = require("../controllers/payment/payment")
// const { verifyPaymentPaytm } = require("../controllers/Paytm/transaction-status");
const { checkStatus, startPayment } = require("../controllers/payment/PhonePay/payment");
const { walletPayment } = require("../controllers/payment/PhonePay/walletPayment");

const router = express.Router();

router.post("/initiatePayment", initiatePayment);
router.post("/verifyPayement", verifyPayment);

// router.post("/initiatePayment-paytm", initiatePaymentPaytm)
// router.post("/verifyPayment-paytm", verifyPaymentPaytm)
router.post("/verifyPayment-phonePay/:transactionId", checkStatus);
router.post("/phonePay/initiate", startPayment);
router.post("/:customerId/wallet/phonePay/payment", walletPayment);
module.exports = router;
