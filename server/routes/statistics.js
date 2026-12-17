const express = require("express");
const router = express.Router();
const {
  orderStatsByDate,
  orderStatsDetailsByDate,
  graphStatsDetailsByWeek,
  graphOrderStatsByMonth,
  graphOrderStatsByYear,
  orderStatsByEachDay,
  orderStatsDetailsByEachMonth,
  orderStatsDetailsByEachYear,
  salesByDay,
  salesByMonth,
  salesByYear,
} = require("../controllers/statistics/location/order");
const {
  recievedOrderDailyDetails,
  recievedOrderMonthlyDetails,
  recievedOrderYearlyDetails,
} = require("../controllers/statistics/location/recievedOrder");
const {
  deliveredOrderDailyDetails,
  deliveredOrderMonthlyDetails,
  deliveredOrderYearlyDetails,
} = require("../controllers/statistics/location/deliveredOrder");
const {
  cancelledOrderDailyDetails,
  cancelledOrderMonthlyDetails,
  cancelledOrderYearlyDetails,
} = require("../controllers/statistics/location/cancelledOrder");
const {
  pendingOrderDailyDetails,
  pendingOrderMonthlyDetails,
  pendingOrderYearlyDetails,
} = require("../controllers/statistics/location/pendingOrder");
const {
  firstOrderDailyDetails,
  firstOrderMonthlyDetails,
  firstOrderYearlyDetails,
} = require("../controllers/statistics/location/firstOrder");

// location stats
router.post("/location/:locationId", orderStatsByDate);
//router.post("/locations/:locationId", orderStatsByDate);

router.post("/location/:locationId/each-day", orderStatsByEachDay);
//router.post("/locations/:locationId/each-day", orderStatsByEachDay);

router.post("/location/:locationId/each-month", orderStatsDetailsByEachMonth);
//router.post("/locations/:locationId/each-month", orderStatsDetailsByEachMonth);

router.post("/location/:locationId/each-year", orderStatsDetailsByEachYear);
//router.post("/locations/:locationId/each-year", orderStatsDetailsByEachYear);

router.post("/location/:locationId/details", orderStatsDetailsByDate);
//router.get("/locations/:locationId/details", orderStatsDetailsByDate);

router.post("/location/:locationId/week", graphStatsDetailsByWeek);
//router.post("/locations/:locationId/week", graphStatsDetailsByWeek);

router.post("/location/:locationId/month", graphOrderStatsByMonth);
//router.post("/locations/:locationId/month", graphOrderStatsByMonth);

router.get("/location/:locationId/year", graphOrderStatsByYear);
//router.get("/locations/:locationId/year", graphOrderStatsByYear);

//sales api
router.post("/location/:locationId/salesbyday", salesByDay);
router.post("/location/:locationId/salesbymonth", salesByMonth);
router.post("/location/:locationId/salesbyyear", salesByYear);

//Recieved order api
router.post(
  "/location/:locationId/recieved-order/daily-details",
  recievedOrderDailyDetails
);
router.post(
  "/location/:locationId/recieved-order/monthly-details",
  recievedOrderMonthlyDetails
);
router.post(
  "/location/:locationId/recieved-order/yearly-details",
  recievedOrderYearlyDetails
);

// Delivered order APIs
router.post(
  "/location/:locationId/delivered-order/daily-details",
  deliveredOrderDailyDetails
);
router.post(
  "/location/:locationId/delivered-order/monthly-details",
  deliveredOrderMonthlyDetails
);
router.post(
  "/location/:locationId/delivered-order/yearly-details",
  deliveredOrderYearlyDetails
);

// Cancelled order APIs
router.post(
  "/location/:locationId/cancelled-order/daily-details",
  cancelledOrderDailyDetails
);
router.post(
  "/location/:locationId/cancelled-order/monthly-details",
  cancelledOrderMonthlyDetails
);
router.post(
  "/location/:locationId/cancelled-order/yearly-details",
  cancelledOrderYearlyDetails
);

// Pending order APIs
router.post(
  "/location/:locationId/pending-order/daily-details",
  pendingOrderDailyDetails
);
router.post(
  "/location/:locationId/pending-order/monthly-details",
  pendingOrderMonthlyDetails
);
router.post(
  "/location/:locationId/pending-order/yearly-details",
  pendingOrderYearlyDetails
);

// First order APIs
router.post(
  "/location/:locationId/first-order/daily-details",
  firstOrderDailyDetails
);
router.post(
  "/location/:locationId/first-order/monthly-details",
  firstOrderMonthlyDetails
);
router.post(
  "/location/:locationId/first-order/yearly-details",
  firstOrderYearlyDetails
);

module.exports = router;
