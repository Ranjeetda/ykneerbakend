const OrderModal = require("../../models/order");
const moment = require("moment");

/**
 * This controller gets a list of order for a particular location
 * @access  public  role["EMPLOYEE","LOCATION"]
 * @url  POST  /api/v1/order/location/:locationId/slot
 */
module.exports.getOrderBySlot = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { date, slot } = request.body;

    if (!moment(date, "YYYY-MM-DD", true).isValid()) {
      return response.status(400).json({
        success: false,
        message: "Please enter a valid date or valid format!",
        data: null,
      });
    }

    const endDateTime = new Date(date).getTime() + 24 * 60 * 60 * 1000;
    const endDate = moment(endDateTime).format("YYYY-MM-DD");

    // converting date and endDate of format 'YYYY-MM-DD' into ISO format
    // but setting UTC timezone to get the data in IST Timezone only
    const startUTCDateString = moment(date).utcOffset("+05:30").toISOString();
    const endUTCDateString = moment(endDate).utcOffset("+05:30").toISOString();

    const startUTCDate = new Date(startUTCDateString);
    const endUTCDate = new Date(endUTCDateString);

    const fetchedOrder = await OrderModal.find({
      $and: [
        { locationId: locationId },
        { createdAt: { $gte: startUTCDate } },
        { createdAt: { $lt: endUTCDate } },
        { slot: slot },
        { isDeleted: false },
      ],
    })
      .sort({ createdAt: -1 })
      .populate("userId", "name phone")
      .populate("products.productId")
      .populate("deliveryBoyId", "name phone");

    if (!fetchedOrder) {
      return response.status(404).json({
        success: false,
        message: "Failed to find order or LocationId does not exists!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Orders found successfully!",
      data: fetchedOrder,
    });
  } catch (error) {
    console.log(
      "Server Error at getOrderBySlot in order/fetchOrders => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Order!",
      data: error,
    });
  }
};
