const express = require("express");
const router = express.Router();

const {
  addOrder,
  tempToConfirmOrder,
  getOrderById,
  assignOrder,
  deleteOrder,
  getOrderByUserId,
  getOrderByLocationId,
  filterOrdersForLocation,
  getCustomersOrders,
  getAllOrdersByDeliveryBoyId,
  filterOrdersForDeliveryPartner,
  downloadOrderHistory,
  updateOrderStatusDelivered,
  markOrderAsPaid,
  updateCansReturned,
  filterOrdersForCustomer,
  downloadOrderInvoice,
  AllOrdersForCustomer,
  cancelOrder,
  getSecurityMoney,
  pendingOrders,
  cancelledOrders,
  deliveredOrders,
  urgentOrders,
  receivedOrders,
  allOrders,
  userLastOrderCheck,
  cancelledOrdersByMonth,
  getUserRevenueByYear,
  createPaymentMethod,
  getPaymentsMethods,
  updateAllUsers,
} = require("../controllers/order/order");

const { getOrderBySlot } = require("../controllers/order/fetchOrders");

const { totalSecurityMoney } = require("../controllers/order/security-money");

const {
  fetchSecurityRetrunByUserId,
  createSecurityMoneyReturnRecord,
  getAllSecurityMoneyAndCansReturnByUserId,
  getAllPendingSecurityMoneyAndCansReturnByLocationId,
  getAllCompletedSecurityMoneyAndCansReturnByLocationId,
  saveUserProfileAndCreateRecord,
  completeSecurityMoneyReturnRecord,
  cancelSecurityMoneyReturnRecord,
  fetchSecurityMoneyReturnRecord,
} = require("../controllers/order/can-security-return");

const {
  fastDeliveryCharge,
  createFastDeliveryCharge,
  getFastDeliveryCharge,
  updateFastDeliveryCharge,
} = require("../controllers/order/fast-delivery");
const {
  floorCharge,
  createFloorCharge,
  fetchFloorCharge,
  updateFloorCharge,
} = require("../controllers/order/floor-charge");
const { orderPayment, phonePayTempToConfirmOrderApi } = require("../controllers/payment/PhonePay/orderPyment");
const { checkStatus } = require("../middlewares/phonepay/paymentStatus");

// order routes
router.post("/", addOrder);
router.post("/Confirm-order/:orderId", tempToConfirmOrder);

// code added by Junaid
router.get("/securityMoney/:supplierId", getSecurityMoney);
router.get("/pendingOrders/:locationId", pendingOrders);
router.get("/cancelledOrders/:locationId", cancelledOrders);
router.get("/cancelledordersbymonth/:locationId", cancelledOrdersByMonth);
router.get("/deliveredOrders/:locationId", deliveredOrders);
router.get("/urgentOrders/:locationId", urgentOrders);
router.post("/receivedOrders/:locationId", receivedOrders);
router.get("/userlastordercheck/:locationId", userLastOrderCheck);

router.get("/allOrders/:locationId", allOrders);

router.post("/location/:locationId/slot", getOrderBySlot);
// router.post("/locations/:locationId/slot", getOrderBySlot);

//router.post("/delivery-partner/:employeeId", getAllOrdersByDeliveryBoyId);
router.post("/employee/:employeeId", getAllOrdersByDeliveryBoyId);

router.put("/:orderId/delivered", updateOrderStatusDelivered);
router.put("/:orderId/paid", markOrderAsPaid);
// router.patch("/:orderId/paid", markOrderAsPaid);
router.put("/:orderId/cans-returned", updateCansReturned);
// router.patch("/:orderId/cans-returned", updateCansReturned);

router.put("/:orderId/employee/:employeeId", assignOrder);
// router.put("/:orderId/employees/:employeeId", assignOrder);
router.put("/:orderId/cancel", cancelOrder);

//router.get("/filter/locations/:locationId", filterOrdersForLocation);
router.get("/filter/location/:locationId", filterOrdersForLocation);
/*router.get(
  "/filter/delivery-partners/:deliveryPartnerId",
  filterOrdersForDeliveryPartner
);*/
router.get("/filter/employee/:employeeId", filterOrdersForDeliveryPartner);
//router.get("/filter/users/:userId", filterOrdersForCustomer);

router.get("/user/:userId/all", AllOrdersForCustomer);

router.get("/filter/user/:userId", filterOrdersForCustomer);

router.get("/:orderId", getOrderById);

router.get("/user/:userId", getOrderByUserId);
// router.get("/users/:userId", getOrderByUserId);

router.get("/location/:locationId", getOrderByLocationId);
// router.get("/locations/:locationId", getOrderByLocationId);

router.post("/location/:locationId/user/:userId", getCustomersOrders);
// router.post("/locations/:locationId/users/:userId", getCustomersOrders);

router.get("/download-order-history/:locationId", downloadOrderHistory);
// router.get("/download-order-history/locations/:locationId", downloadOrderHistory);

router.delete("/:orderId", deleteOrder);

router.get("/:orderId/download-order-invoice", downloadOrderInvoice);

router.post("/getuserrevenuebyyear/:locationId/:userId", getUserRevenueByYear);

//payments types router----
router.post("/payment-types/:locationId", createPaymentMethod);
router.get("/payment-types/:locationId", getPaymentsMethods);

//******* floor charge routes ---******
router.post("/floor-charge/:locationId", floorCharge);
router.post("/floor-charge/:locationId", createFloorCharge);
router.get("/get-floor-charge/:locationId", fetchFloorCharge);
router.put("/update-floor-charge/:locationId", updateFloorCharge);

//************* Fast delivery charge routes */
router.post(
  "/create-fast-delivery-charge/:locationId",
  createFastDeliveryCharge
);
router.post("/fast-delivery-charge/:locationId", fastDeliveryCharge);
router.get("/get-fast-delivery-charge/:locationId", getFastDeliveryCharge);
router.put(
  "/update-fast-delivery-charge/:locationId",
  updateFastDeliveryCharge
);

router.post("/total-security-money/:locationId/:userId", totalSecurityMoney);

router.put("/updatealluserdetails", updateAllUsers);

//baad main likhne wala hu
router.get(
  "/:userId/fetch-secureproducts-and-cans",
  fetchSecurityRetrunByUserId
);

//dalna hai
router.post("/:locationId/:userId/create-securitymoney-can-return", createSecurityMoneyReturnRecord);

router.get("/:userId/fetch-securitymoney-can-return", fetchSecurityMoneyReturnRecord);

router.post("/:returnRecordId/cancel-securitymoney-can-return", cancelSecurityMoneyReturnRecord);

router.get(
  "/:userId/fetch-securitymoney-can-return",
  getAllSecurityMoneyAndCansReturnByUserId
);
router.get(
  "/location/:locationId/fetch-securitymoney-can-return/pending",
  getAllPendingSecurityMoneyAndCansReturnByLocationId
);
router.get(
  "/location/:locationId/fetch-securitymoney-can-return/completed",
  getAllCompletedSecurityMoneyAndCansReturnByLocationId
);
router.put(
  "/:returnRecordId/complete-securitymoney-can-return",
  completeSecurityMoneyReturnRecord
);
router.post(
  "/:locationId/:userId/create-can-return-request",
  saveUserProfileAndCreateRecord
);

router.post("/:orderId/payment", orderPayment);
router.post("/:orderId/confirm", checkStatus, phonePayTempToConfirmOrderApi);

module.exports = router;
