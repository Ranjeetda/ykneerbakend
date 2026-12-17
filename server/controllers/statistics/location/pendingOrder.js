const OrderModel = require("../../../models/order");
const moment = require("moment");

module.exports.pendingOrderDailyDetails = async (request, response) => {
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
        const details = {

        }
        for (let date = moment(monthStart); date.isBefore(monthEnd); date.add(1, 'day')) {
            details[date.format('D')] = [{ count: 0 }]
        }
        const pendingOrders = await OrderModel.find(
            {
                locationId: locationId,
                createdAt: { $gte: monthStart, $lte: monthEnd },
                status: { $in: ["RECEIVED", "ASSIGNED", "POSTPONED"] }
            }
        ).select("status createdAt");
        pendingOrders.forEach(order => {
            const dateTime = moment(order.createdAt);
            const day = dateTime.format('D');
            details[day][0].count += 1;
        });
        return response.status(200).json({
            success: true,
            message: "Data found successfully!",
            data: [details]
        });

    } catch (error) {
        console.log(
            "Error at daily pendingOrderDetails in statistics/location/pendingOrder => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get the recieved order details!",
            data: error,
        });
    }
}

module.exports.pendingOrderMonthlyDetails = async (request, response) => {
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
        const details = {};
        for (let date = moment(yearStart); date.isBefore(yearEnd); date.add(1, 'month').startOf('month')) {
            details[date.format('MMMM')] = [{ count: 0 }];
        }

        const pendingOrders = await OrderModel.find(
            {
                locationId: locationId,
                createdAt: { $gte: yearStart, $lte: yearEnd },
                status: { $in: ["RECEIVED", "ASSIGNED", "POSTPONED"] }
            }
        ).select("status createdAt");

        pendingOrders.forEach(order => {
            const dateTime = moment(order.createdAt);
            const month = dateTime.format('MMMM');
            details[month][0].count += 1;
        });
        return response.status(200).json({
            success: true,
            message: "Data found successfully!",
            data: [details]
        });

    } catch (error) {
        console.log(
            "Error at monthly pendingOrderDetails in statistics/location/pendingOrder => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get the recieved order details!",
            data: error,
        });
    }
}

module.exports.pendingOrderYearlyDetails = async (request, response) => {
    try {
        const { locationId } = request.params;
        const currentYear = parseInt(moment().year());
        const startYear = 2022;
        const details = {

        }
        for (let year = startYear; year <= currentYear; year++) {
            details[year] = [{ count: 0 }];
        }
        const pendingOrders = await OrderModel.find(
            {
                locationId: locationId,
                status: { $in: ["RECEIVED", "ASSIGNED", "POSTPONED"] }
            }
        ).select("status createdAt");

        pendingOrders.forEach(order => {
            const dateTime = moment(order.createdAt);
            const year = dateTime.format('YYYY');
            details[year][0].count += 1;
        });
        return response.status(200).json({
            success: true,
            message: "Data found successfully!",
            data: [details]
        });

    } catch (error) {
        console.log(
            "Error at yearly pendingOrderDetails in statistics/location/pendingOrder => Error : ",
            error
        );
        return response.status(500).json({
            success: false,
            message: "Server Error! Failed to get the recieved order details!",
            data: error,
        });
    }
}

