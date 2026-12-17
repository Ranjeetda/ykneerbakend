const UserModel = require("../../models/user");
const SupplierModel = require("../../models/supplier");
const OrderModel = require("../../models/order");

const moment = require("moment");
const { salesByCategoryAndQuantity } = require("../../services/sales/sales");

module.exports.customerOnboardWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };
    const PreviousWeekCustomers = await UserModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    }).count();
    const CurrentWeekCustomers = await UserModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    }).count();

    const obj = {
      PreviousData: PreviousWeekCustomers,
      CurrentWeekData: PreviousWeekCustomers + CurrentWeekCustomers,
      Change: CurrentWeekCustomers,
    };

    return response.status(200).json({
      success: true,
      message: "Customer Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at customerOnboardWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.customerOnboardMonth = async (request, response, next) => {
  try {
    const { year, month } = request.body;
    let nextYear;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 01;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    if (year < 2021 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Cannot Process your query!",
        data: null,
      });
    }

    const monthStartString = moment("" + year + "-" + month + "-01")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment("" + nextYear + "-" + nextMonth + "-01")
      .utcOffset("+05:30")
      .toISOString();

    // PREVIOUS DATA

    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = monthStartString;

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: monthStartString, $lt: monthEndString };

    const PreviousData = await UserModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    }).count();
    const CurrentMonthData = await UserModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    }).count();
    const obj = {
      PreviousData: PreviousData,
      CurrentMonthData: PreviousData + CurrentMonthData,
      Change: CurrentMonthData,
    };

    return response.status(200).json({
      success: true,
      message: "Customer Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at customerOnboardMonth in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.supplierOnboardWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };
    const PreviousSuppliers = await SupplierModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    }).count();
    const CurrentWeekSuppliers = await SupplierModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    }).count();

    const obj = {
      PreviousData: PreviousSuppliers,
      CurrentWeekData: PreviousSuppliers + CurrentWeekSuppliers,
      Change: CurrentWeekSuppliers,
    };

    return response.status(200).json({
      success: true,
      message: "Supplier Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at supplierOnboardWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.supplierOnboardMonth = async (request, response, next) => {
  try {
    const { year, month } = request.body;
    let nextYear;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 01;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    if (year < 2021 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Cannot Process your query!",
        data: null,
      });
    }

    const monthStartString = moment("" + year + "-" + month + "-01")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment("" + nextYear + "-" + nextMonth + "-01")
      .utcOffset("+05:30")
      .toISOString();

    // PREVIOUS DATA

    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = monthStartString;

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: monthStartString, $lt: monthEndString };

    const PreviousData = await SupplierModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    }).count();
    const CurrentMonthData = await SupplierModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    }).count();
    const obj = {
      PreviousData: PreviousData,
      CurrentMonthData: PreviousData + CurrentMonthData,
      Change: CurrentMonthData,
    };

    return response.status(200).json({
      success: true,
      message: "Supplier Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at supplierOnboardMonth in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.moneyFlowWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };

    const PreviousData = await OrderModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    });
    const CurrentWeekData = await OrderModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    });

    let previousSum = 0;
    let currentSum = 0;

    for (let i = 0; i < PreviousData.length; i++) {
      previousSum += PreviousData[i].finalPaymentAmount;
    }

    for (let i = 0; i < CurrentWeekData.length; i++) {
      currentSum += CurrentWeekData[i].finalPaymentAmount;
    }

    const obj = {
      PreviousData: previousSum,
      CurrentWeekData: previousSum + currentSum,
      Change: currentSum,
    };

    return response.status(200).json({
      success: true,
      message: "Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at moneyFlowWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.moneyFlowMonth = async (request, response, next) => {
  try {
    const { year, month } = request.body;
    let nextYear;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 01;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    if (year < 2021 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Cannot Process your query!",
        data: null,
      });
    }

    const monthStartString = moment("" + year + "-" + month + "-01")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment("" + nextYear + "-" + nextMonth + "-01")
      .utcOffset("+05:30")
      .toISOString();

    // PREVIOUS DATA

    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = monthStartString;

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: monthStartString, $lt: monthEndString };

    const PreviousData = await OrderModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    });
    const CurrentMonthData = await OrderModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    });
    /*
    const PreviousData = await OrderModel.aggregate([
      {
        $match: {
          $and: [
            {
              createdAt: {
                $gte: previousUTCStart,
              },
              createdAt: {
                $lt: previousUTCEnd,
              },
            },
          ],
        },
      },
      {
        $group: { _id: null, sum: { $sum: "$finalPaymentAmount" } },
      },
    ]);

    console.log(PreviousData);*/

    let previousSum = 0;
    let currentSum = 0;

    for (let i = 0; i < PreviousData.length; i++) {
      previousSum += PreviousData[i].finalPaymentAmount;
    }

    for (let i = 0; i < CurrentMonthData.length; i++) {
      currentSum += CurrentMonthData[i].finalPaymentAmount;
    }

    const obj = {
      PreviousData: previousSum,
      CurrentMonthData: previousSum + currentSum,
      Change: currentSum,
    };

    return response.status(200).json({
      success: true,
      message: "Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at moneyFlowMonth in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.orderPlacedWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };
    const PreviousOrders = await OrderModel.find({
      createdAt: createdAt1,
      isDeleted: false,
    }).count();
    const CurrentWeekOrders = await OrderModel.find({
      createdAt: createdAt2,
      isDeleted: false,
    }).count();

    const obj = {
      PreviousData: PreviousOrders,
      CurrentWeekData: PreviousOrders + CurrentWeekOrders,
      Change: CurrentWeekOrders,
    };

    return response.status(200).json({
      success: true,
      message: "Order Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at orderPlacedWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.orderCancelledWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };
    const PreviousOrders = await OrderModel.find({
      createdAt: createdAt1,
      status: "CANCELLED",
      isDeleted: false,
    }).count();
    const CurrentWeekOrders = await OrderModel.find({
      createdAt: createdAt2,
      status: "CANCELLED",
      isDeleted: false,
    }).count();

    const obj = {
      PreviousData: PreviousOrders,
      CurrentWeekData: PreviousOrders + CurrentWeekOrders,
      Change: CurrentWeekOrders,
    };

    return response.status(200).json({
      success: true,
      message: "Order Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at orderCancelledWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.fastDeliveryOrderWeek = async (request, response, next) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };
    const PreviousOrders = await OrderModel.find({
      createdAt: createdAt1,
      urgency: "URGENT",
      isDeleted: false,
    }).count();
    const CurrentWeekOrders = await OrderModel.find({
      createdAt: createdAt2,
      urgency: "URGENT",
      isDeleted: false,
    }).count();

    const obj = {
      PreviousData: PreviousOrders,
      CurrentWeekData: PreviousOrders + CurrentWeekOrders,
      Change: CurrentWeekOrders,
    };

    return response.status(200).json({
      success: true,
      message: "Order Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at fastDeliveryOrderWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.fastDeliveryOrderMonth = async (request, response, next) => {
  try {
    const { year, month } = request.body;
    let nextYear;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 01;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    if (year < 2021 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Cannot Process your query!",
        data: null,
      });
    }

    const monthStartString = moment("" + year + "-" + month + "-01")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment("" + nextYear + "-" + nextMonth + "-01")
      .utcOffset("+05:30")
      .toISOString();

    // PREVIOUS DATA

    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = monthStartString;

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: monthStartString, $lt: monthEndString };

    const PreviousData = await OrderModel.find({
      createdAt: createdAt1,
      urgency: "URGENT",
      isDeleted: false,
    }).count();
    const CurrentMonthData = await OrderModel.find({
      createdAt: createdAt2,
      urgency: "URGENT",
      isDeleted: false,
    }).count();
    const obj = {
      PreviousData: PreviousData,
      CurrentMonthData: PreviousData + CurrentMonthData,
      Change: CurrentMonthData,
    };

    return response.status(200).json({
      success: true,
      message: "Order Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at fastDeliveryOrderMonth in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the stats!",
      data: error,
    });
  }
};

module.exports.salesQuantityAndCategoryTotal = async (
  request,
  response,
  next
) => {
  try {
    const StartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const UTCStartDate = moment(StartDate).utcOffset("+05:30").toISOString();
    const UTCEndDate = new Date(Date.now()).toISOString();
    const createdAt = { $gte: UTCStartDate, $lt: UTCEndDate };
    const obj = await salesByCategoryAndQuantity(createdAt);
    response.json(obj);
  } catch (error) {
    console.log(
      "Error at salesQuantityAndCategoryTotal in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the data!",
      data: error,
    });
  }
};

module.exports.salesQuantityAndCategoryWeek = async (
  request,
  response,
  next
) => {
  try {
    const { startDate } = request.body;

    // checking for any bad formatted dates
    if (!moment(startDate, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid start date or valid format!",
        data: null,
      });
    }

    const endDate = moment(startDate).add(6, "days").format("YYYY-MM-DD");

    // forwarding endDate to start of next day

    let tempEnd = new Date(endDate).getTime() + 24 * 60 * 60 * 1000;
    const finalEndDate = moment(tempEnd).format("YYYY-MM-DD");

    // converting IST date to UTC date and converting to ISO format
    const startUTCDateString = moment(startDate)
      .utcOffset("+05:30")
      .toISOString();
    const endUTCDateString = moment(finalEndDate)
      .utcOffset("+05:30")
      .toISOString();

    // previous data
    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousEndDate = moment(endDate)
      .subtract(6, "days")
      .format("YYYY-MM-DD");

    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = moment(previousEndDate)
      .utcOffset("+05:30")
      .toISOString();

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: startUTCDateString, $lt: endUTCDateString };

    const obj1 = await salesByCategoryAndQuantity(createdAt1);
    const obj2 = await salesByCategoryAndQuantity(createdAt2);

    /* console.log(obj1);
    console.log(obj2);*/

    const obj = {
      PreviousData: obj1,
      CurrentWeekData: obj2,
    };

    //console.log(sales.length);
    return response.status(200).json({
      success: true,
      message: "Product Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at salesQuantityAndCategoryWeek in dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the data!",
      data: error,
    });
  }
};

module.exports.salesQuantityAndCategoryMonth = async (
  request,
  response,
  next
) => {
  try {
    const { year, month } = request.body;
    let nextYear;
    if (month === 12) {
      nextYear = year + 1;
      nextMonth = 01;
    } else {
      nextYear = year;
      nextMonth = month + 1;
    }

    if (year < 2021 || month > 12) {
      return response.status(400).json({
        success: false,
        message: "Cannot Process your query!",
        data: null,
      });
    }

    const monthStartString = moment("" + year + "-" + month + "-01")
      .utcOffset("+05:30")
      .toISOString();
    const monthEndString = moment("" + nextYear + "-" + nextMonth + "-01")
      .utcOffset("+05:30")
      .toISOString();

    // PREVIOUS DATA

    const previousStartDate = moment("2021-01-01").format("YYYY-MM-DD");
    const previousUTCStart = moment(previousStartDate)
      .utcOffset("+05:30")
      .toISOString();
    const previousUTCEnd = monthStartString;

    const createdAt1 = { $gte: previousUTCStart, $lt: previousUTCEnd };
    const createdAt2 = { $gte: monthStartString, $lt: monthEndString };

    const obj1 = await salesByCategoryAndQuantity(createdAt1);
    const obj2 = await salesByCategoryAndQuantity(createdAt2);

    /* console.log(obj1);
    console.log(obj2);*/

    const obj = {
      PreviousData: obj1,
      CurrentMonthData: obj2,
    };

    //console.log(sales.length);
    return response.status(200).json({
      success: true,
      message: "Product Data Found Successfully!",
      data: obj,
    });
  } catch (error) {
    console.log(
      "Error at salesQuantityAndCategoryMonthin dashboard/dashboard => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the data!",
      data: error,
    });
  }
};
