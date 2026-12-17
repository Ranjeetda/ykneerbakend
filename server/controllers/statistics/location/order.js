const OrderModel = require("../../../models/order");
const ProductModel = require("../../../models/product");
const moment = require("moment");
const mongoose = require("mongoose");
const { calculateEarnings } = require("../../../utils/calEarnings");
const config = require("../../../configs/config");

const calculateStatics = (createdOrders, deliveredOrders) => {
  // calculating total orders of the day
  const totalOrdersReceived = createdOrders.length;

  // calculating total delivered orders
  const totalDeliveredOrders = deliveredOrders.length;

  // calculating total earnings for the delivered orders
  let totalEarnings = 0;
  let totalEarningsCash = 0;
  let totalEarningsUpi = 0;
  let totalRevenue = 0;
  let totalSecurityMoney = 0;
  let totalDue = 0;
  let totalDueReturned = 0;

  deliveredOrders.forEach((order) => {
    if (order.paymentType === "COD") {
      totalEarningsCash += order.cashReceived;
      totalEarnings += order.cashReceived;
    } else {
      if (!order.cashReceived || order.cashReceived === 0) {
        totalEarningsUpi +=
          order.orderAmount -
          order.walletMoneyUsed +
          order.securityMoney -
          order.discountAmount;
        totalEarnings +=
          order.orderAmount -
          order.walletMoneyUsed +
          order.securityMoney -
          order.discountAmount;
      } else {
        totalEarningsUpi += order.cashReceived;
        totalEarnings += order.cashReceived;
      }
    }
    order.products.forEach((product) => {
      totalRevenue += product.productQty * product.unitPrice;
    });
    totalSecurityMoney += order.securityMoney;
    var orderAmount =
      order.orderAmount + order.securityMoney - order.discountAmount;
    var cashReceived = order.cashReceived ? order.cashReceived : orderAmount;
    if (orderAmount >= cashReceived) {
      totalDue += orderAmount - cashReceived;
    } else {
      totalDueReturned += cashReceived - orderAmount;
    }
  });

  // calculating undelivered orders
  const notDeliveredOrders = createdOrders.filter(
    (element) => element.status !== "DELIVERED"
  );
  const totalNotDeliveredOrders = notDeliveredOrders.length;

  // calculating pending orders
  const pendingStatus = ["RECEIVED", "ASSIGNED", "POSTPONED"];
  const pendingOrders = createdOrders.filter((element) =>
    pendingStatus.includes(element.status)
  );

  // calculating cancelled orders
  const cancelledOrders = createdOrders.filter(
    (element) => element.status === "CANCELLED"
  );
  const totalCancelledOrders = cancelledOrders.length;
  let totalRevenueLossOrders = 0;

  cancelledOrders.forEach((order) => {
    totalRevenueLossOrders +=
      order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
  });

  // calculating total pending revenue
  let totalPendingRevenue = 0;
  pendingOrders.forEach((order) => {
    totalPendingRevenue +=
      order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
  });

  // calculating if any user's first order is there after a delivered order
  const firstOrders = deliveredOrders.filter(
    (element) => element.isFirst === true
  );
  const firstOrderCount = firstOrders.length;

  // returning this data
  const result = {
    totalOrdersReceived: totalOrdersReceived,
    totalDeliveredOrders: totalDeliveredOrders,
    totalNotDeliveredOrders: totalNotDeliveredOrders,
    totalCancelledOrders: totalCancelledOrders,
    totalRevenueLossOrders: totalRevenueLossOrders,
    totalPendingRevenue: totalPendingRevenue,
    totalEarnings: Number(totalEarnings).toFixed(2),
    totalRevenue: Number(totalRevenue).toFixed(2),
    firstOrderCount: firstOrderCount,
    totalSecurityMoney: totalSecurityMoney,
    totalEarningsCash: totalEarningsCash,
    totalEarningsUpi: totalEarningsUpi,
    totalDue: totalDue,
    totalDueReturned: totalDueReturned,
  };

  return result;
};

/**
 * This controller gets the order stats of a particular location at a particular date
 * @access    public  role['LOCATION']
 * @url       POST api/v1/statistics/:locationId
 */
module.exports.orderStatsByDate = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { date } = request.body;

    if (!moment(date, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid date in the correct format!",
        data: null,
      });
    }

    const startOfDay = moment(date).startOf("day");
    const endOfDay = moment(date).endOf("day");
    const createdOrders = await OrderModel.find({
      locationId: locationId,
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: startOfDay, $lte: endOfDay },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );
    const responseData = calculateStatics(createdOrders, deliveredOrders);

    return response.status(200).json({
      success: true,
      message: "Order Data found Successfully!",
      data: responseData,
    });
  } catch (error) {
    console.log(
      "Error at orderStatsByDate in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller gets the order stats of a particular location at a particular date
 * @access    public  role['LOCATION']
 * @url       POST api/v1/statistics/location/:locationId/each-day
 */
module.exports.orderStatsByEachDay = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { date } = request.body;

    if (!moment(date, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid date in the correct format!",
        data: null,
      });
    }

    const endDateTime = new Date(date).getTime() + 24 * 60 * 60 * 1000;
    const endDate = moment(endDateTime).format("YYYY-MM-DD");

    const startUTCDateString = moment(date).utcOffset("+05:30").toISOString();
    const endUTCDateString = moment(endDate).utcOffset("+05:30").toISOString();

    const startUTCDate = new Date(startUTCDateString);
    const endUTCDate = new Date(endUTCDateString);

    const createdOrders = await OrderModel.find({
      locationId: locationId,
      createdAt: { $gte: startUTCDate, $lte: endUTCDate },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: startUTCDate, $lte: endUTCDate },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const responseData = calculateStatics(createdOrders, deliveredOrders);
    return response.status(200).json({
      success: true,
      message: "Order Data found Successfully!",
      data: responseData,
    });
  } catch (error) {
    console.log(
      "Error at orderStatsByDate in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller returns the details of orders stats for the duration of start and end date (both included).
 * @access    public  role['LOCATION']
 * @url       POST api/v1/statistics/location/:locationId/details
 */
module.exports.orderStatsDetailsByDate = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { startDate, endDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    // checking for any bad formatted dates
    if (!moment(endDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid end date or valid format!",
        data: null,
      });
    }

    // checking if the end date is smaller than start date
    if (moment(endDate).isBefore(startDate)) {
      return response.status(400).json({
        success: false,
        message: "Please enter end date less than start date!",
        data: null,
      });
    }

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting startDate and endDate of format 'YYYY-MM-DD' into ISO format
    // but setting UTC timezone to get the data in IST Timezone only
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const startUTCDate = new Date(startUTCDateString);
    const endUTCDate = new Date(endUTCDateString);

    const createdOrders = await OrderModel.find({
      locationId: locationId,
      createdAt: { $gte: startUTCDate, $lte: endUTCDate },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: startUTCDate, $lte: endUTCDate },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const responseData = calculateStatics(createdOrders, deliveredOrders);
    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: responseData,
    });
  } catch (error) {
    console.log(
      "Error at orderStatsDetailsByDate in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller returns the details of orders stats for the duration of start and end date (both included).
 * @access    public  role['LOCATION']
 * @url       POST /api/v1/statistics/location/:locationId/each-month
 */
module.exports.orderStatsDetailsByEachMonth = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;
    var { year, month } = request.body;
    month = parseInt(month);

    let nextYear;
    let nextMonth;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 1;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    const monthStartString = moment(`${year}-${month}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment(`${nextYear}-${nextMonth}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();

    const monthStart = new Date(monthStartString);
    const monthEnd = new Date(monthEndString);
    const createdOrders = await OrderModel.find({
      locationId: locationId,
      createdAt: { $gte: monthStart, $lte: monthEnd },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: monthStart, $lte: monthEnd },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const responseData = calculateStatics(createdOrders, deliveredOrders);

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: responseData,
    });
  } catch (error) {
    console.log(
      "Error at orderStatsDetailsByEachMonth in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller takes the entire data of that location and bifurcates it based on year.
 * @access      public  role['LOCATION']
 * @url         POST  /api/v1/statistics/location/:locationId/each-year
 */
module.exports.orderStatsDetailsByEachYear = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;
    const { year } = request.body;

    const yearStartString = moment("" + year + "-01-01")
      .utcOffset("+05:30")
      .toISOString();
    const yearEndString = moment("" + (parseInt(year) + 1) + "-01-01")
      .utcOffset("+05:30")
      .toISOString();

    const yearStart = new Date(yearStartString);
    const yearEnd = new Date(yearEndString);

    const createdOrders = await OrderModel.find({
      locationId: locationId,
      createdAt: { $gte: yearStart, $lte: yearEnd },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: yearStart, $lte: yearEnd },
    }).select(
      "status fastDeliveryCharges floorCharges orderAmount isFirst cashReceived securityMoney walletMoneyUsed paymentType discountAmount products"
    );

    const responseData = calculateStatics(createdOrders, deliveredOrders);

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: responseData,
    });
  } catch (error) {
    console.log(
      "Error at graphOrderStatsByEachYear in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller returns the details of orders stats for the duration of start and end date (both included).
 * @access    public  role['LOCATION']
 * @url       api/v1/statistics/location/:locationId/week
 */
module.exports.graphStatsDetailsByWeek = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { year, month } = request.body;
    month = parseInt(month);
    let nextYear;
    let nextMonth;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 1;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    const monthStartString = moment(`${year}-${month}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment(`${nextYear}-${nextMonth}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    console.log(monthStartString);
    console.log(monthEndString);
    const monthStart = new Date(monthStartString);
    const monthEnd = new Date(monthEndString);

    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: monthStart, $lte: monthEnd },
    }).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");
    const weeklyRevenue = {};

    deliveredOrders.forEach((order) => {
      const dateTime = moment(order.deliveryTime);
      const weekNumber =
        dateTime.week() - moment(dateTime).startOf("month").week() + 1;
      const monthName = dateTime.format("MMMM");
      console.log(monthName);
      const weekName = `week${weekNumber}`;

      if (!weeklyRevenue[weekName]) {
        weeklyRevenue[weekName] = [
          {
            count: 0,
            totalAmount: 0,
          },
        ];
      }

      weeklyRevenue[weekName][0].count += 1;
      weeklyRevenue[weekName][0].totalAmount +=
        order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [weeklyRevenue],
    });
  } catch (error) {
    console.log(
      "Error at orderStatsDetailsByDate in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller gets the data of the said year and bifurcates them into months based on order delivered and not delivered
 * @access      public  role['LOCATION']
 * @returns     /api/v1/statistics/location/:locationId/month
 */
module.exports.graphOrderStatsByMonth = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { year } = request.body;

    const yearStart = moment("" + year + "-01-01")
      .utcOffset("+05:30")
      .toISOString();
    const yearEnd = moment("" + (parseInt(year) + 1) + "-01-01")
      .utcOffset("+05:30")
      .toISOString();
    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: yearStart, $lte: yearEnd },
    }).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");

    const monthlyRevenue = {};

    deliveredOrders.forEach((order) => {
      const dateTime = moment(order.deliveryTime);
      const monthName = dateTime.format("MMMM");

      if (!monthlyRevenue[monthName]) {
        monthlyRevenue[monthName] = [
          {
            count: 0,
            totalAmount: 0,
          },
        ];
      }

      monthlyRevenue[monthName][0].count += 1;
      monthlyRevenue[monthName][0].totalAmount +=
        order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [monthlyRevenue],
    });
  } catch (error) {
    console.log(
      "Error at graphOrderStatsByMonth in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller takes the entire data of that location and bifurcates it based on year.
 * @access      public  role['LOCATION']
 * @url         /api/v1/statistics/location/:locationId/year
 */
module.exports.graphOrderStatsByYear = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const deliveredOrders = await OrderModel.find({
      locationId: locationId,
      status: "DELIVERED",
    }).select("fastDeliveryCharges floorCharges orderAmount deliveryTime");

    const yearlyRevenue = {};

    deliveredOrders.forEach((order) => {
      const dateTime = moment(order.deliveryTime);
      const year = dateTime.format("YYYY");

      if (!yearlyRevenue[year]) {
        yearlyRevenue[year] = [
          {
            count: 0,
            totalAmount: 0,
          },
        ];
      }

      yearlyRevenue[year][0].count += 1;
      yearlyRevenue[year][0].totalAmount +=
        order.fastDeliveryCharges + order.floorCharges + order.orderAmount;
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: [yearlyRevenue],
    });

    return response.status(200).json({
      success: true,
      message: "Data found successfully!",
      data: result,
    });
  } catch (error) {
    console.log(
      "Error at graphOrderStatsByYear in statistics/location/order => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller takes the entire data of sales for that location by date
 * @access      public  role['LOCATION']
 * @url         GET    /api/v1/statistics/location/:locationId/salesbyday?date
 */
module.exports.salesByDay = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { date } = request.body;

    const startDate = moment(date).startOf("day").toDate();
    const endDate = moment(date).endOf("day").toDate();

    const orders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: startDate, $lt: endDate },
      status: "DELIVERED",
    }).populate({
      path: "products.productId",
      model: "Product",
    });

    let totalCansReturned = 0;
    const result = [];

    for (const order of orders) {
      for (const product of order.products) {
        const productId = product.productId;
        const productQty = product.productQty;

        const productDetails = await ProductModel.findById(productId);
        if (!productDetails) {
          continue;
        }

        const productName = productDetails.brandName;
        const unitPrice = productDetails.unitPrice;
        const revenue = unitPrice * productQty;

        const existingProduct = result.find(
          (item) => item.productName === productName
        );
        if (existingProduct) {
          existingProduct.totalQuantity += productQty;
          existingProduct.totalRevenueGenerate += revenue;
        } else {
          result.push({
            productName: productName,
            productId: productId,
            totalQuantity: productQty,
            totalRevenueGenerate: revenue,
          });
        }
      }

      totalCansReturned += order.cansReturned;
    }

    response.json({ totalCansReturned: totalCansReturned, data: result });
  } catch (error) {
    console.log("Error at salesByDay => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller takes the entire data of sales for that location by month
 * @access      public  role['LOCATION']
 * @url         GET    /api/v1/statistics/location/:locationId/salesbymonth?month=&year=
 */
module.exports.salesByMonth = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    var { year, month } = request.body;
    month = parseInt(month);
    let nextYear;
    let nextMonth;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 1;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    const monthStartString = moment(`${year}-${month}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment(`${nextYear}-${nextMonth}-01`, "YYYY-MM-DD")
      .utcOffset("+05:30")
      .toISOString();
    const monthStart = new Date(monthStartString);
    const monthEnd = new Date(monthEndString);
    console.log(monthStart);
    console.log(monthEnd);
    const orders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: monthStart, $lt: monthEnd },
      status: "DELIVERED",
    }).populate({
      path: "products.productId",
      model: "Product",
    });

    let totalCansReturned = 0;
    const result = [];

    for (const order of orders) {
      totalCansReturned += order.cansReturned;

      for (const product of order.products) {
        const productId = product.productId;
        const productQty = product.productQty;

        const productDetails = await ProductModel.findById(productId);
        if (!productDetails) {
          continue;
        }

        const productName = productDetails.brandName;
        const unitPrice = productDetails.unitPrice;
        const revenue = unitPrice * productQty;

        const existingProduct = result.find(
          (item) => item.productName === productName
        );
        if (existingProduct) {
          existingProduct.totalQuantity += productQty;
          existingProduct.totalRevenueGenerate += revenue;
        } else {
          result.push({
            productName: productName,
            productId: productId,
            totalQuantity: productQty,
            totalRevenueGenerate: revenue,
          });
        }
      }
    }

    response.json({ totalCansReturned: totalCansReturned, data: result });
  } catch (error) {
    console.log("Error at salesByMonth => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

/**
 * This controller takes the entire data of sales for that location by year
 * @access      public  role['LOCATION']
 * @url         GET    /api/v1/statistics/location/:locationId/salesbyyear?year
 */
module.exports.salesByYear = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { year } = request.body;

    const startDate = moment().year(year).startOf("year").toDate();
    const endDate = moment().year(year).endOf("year").toDate();
    console.log(startDate);
    console.log(endDate);
    const orders = await OrderModel.find({
      locationId: locationId,
      deliveryTime: { $gte: startDate, $lt: endDate },
      status: "DELIVERED",
    }).populate({
      path: "products.productId",
      model: "Product",
    });

    let totalCansReturned = 0;
    const result = [];

    for (const order of orders) {
      totalCansReturned += order.cansReturned;

      for (const product of order.products) {
        const productId = product.productId;
        const productQty = product.productQty;

        const productDetails = await ProductModel.findById(productId);
        if (!productDetails) {
          continue;
        }

        const productName = productDetails.brandName;
        const unitPrice = productDetails.unitPrice;
        const revenue = unitPrice * productQty;

        const existingProduct = result.find(
          (item) => item.productName === productName
        );
        if (existingProduct) {
          existingProduct.totalQuantity += productQty;
          existingProduct.totalRevenueGenerate += revenue;
        } else {
          result.push({
            productName: productName,
            productId: productId,
            totalQuantity: productQty,
            totalRevenueGenerate: revenue,
          });
        }
      }
    }

    response.json({ totalCansReturned: totalCansReturned, data: result });
  } catch (error) {
    console.log("Error at salesByYear => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};
