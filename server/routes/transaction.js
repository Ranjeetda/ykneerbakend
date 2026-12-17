const express = require("express");
const router = express.Router();
const {
  addTransaction,
  getTransactionById,
  getAllTransactionsForUser,
  getAllTransactionsForLocation,
  getAllTransactionsHistoryOfUser,
  getAllTransactionsHistoryOfUserBySupplier,
} = require("../controllers/transaction/transaction");

router.post("/", addTransaction);
router.get("/:transactionId", getTransactionById);

router.get("/user/:userId", getAllTransactionsForUser);
// router.get("/users/:userId", getAllTransactionsForUser);

router.get("/location/:locationId", getAllTransactionsForLocation);
// router.get("/locations/:locationId", getAllTransactionsForLocation);

router.get("/transaction-history/:userId", getAllTransactionsHistoryOfUser);
router.get(
  "/transaction-history/:locationId/:userId",
  getAllTransactionsHistoryOfUserBySupplier
);

module.exports = router;
