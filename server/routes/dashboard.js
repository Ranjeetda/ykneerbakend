const express = require("express");
const {
  customerOnboardWeek,
  customerOnboardMonth,
  supplierOnboardWeek,
  supplierOnboardMonth,
  moneyFlowWeek,
  moneyFlowMonth,
  orderPlacedWeek,
  orderCancelledWeek,
  fastDeliveryOrderWeek,
  fastDeliveryOrderMonth,
  salesQuantityAndCategoryTotal,
  salesQuantityAndCategoryWeek,
  salesQuantityAndCategoryMonth,
} = require("../controllers/dashboard/dashboard");
const router = express.Router();

router.post("/customer/onBoard/week", customerOnboardWeek);
router.post("/customer/onBoard/month", customerOnboardMonth);
router.post("/supplier/onBoard/week", supplierOnboardWeek);
router.post("/supplier/onBoard/month", supplierOnboardMonth);
router.post("/moneyFlow/week", moneyFlowWeek);
router.post("/moneyFlow/month", moneyFlowMonth);
router.post("/order/placed/week", orderPlacedWeek);
router.post("/order/cancelled/week", orderCancelledWeek);
router.post("/order/urgentOrder/week", fastDeliveryOrderWeek);
router.post("/order/urgentOrder/month", fastDeliveryOrderMonth);
router.get("/sales/products/total", salesQuantityAndCategoryTotal);
router.post("/sales/products/week", salesQuantityAndCategoryWeek);
router.post("/sales/products/month", salesQuantityAndCategoryMonth);

module.exports = router;
