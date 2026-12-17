const FastDeliveryChargeModel = require("../../models/fast-delivery-charge");

/**
 * This controller creates a new fast delivery charge data in the database.
 * @access      private
 * @url         POST /api/v1/orders/create-fast-delivery-charge/:locationId
 */
module.exports.createFastDeliveryCharge = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { charges } = request.body;

    const fastDeliveryChargeData = await FastDeliveryChargeModel.create({
      charges,
      locationId: locationId,
    });

    if (!fastDeliveryChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to create fast delivery charge data",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Fast delivery charge data created successfully!",
      data: fastDeliveryChargeData,
    });
  } catch (error) {
    console.log("Error at createFastDeliveryCharge => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create fast delivery charge data!",
      data: error,
    });
  }
};

/**
 * This controller retrieves the Fast Delivery Charge data from the database.
 * @access      public
 * @url         GET /api/v1/orders/get-fast-delivery-charge/:locationId
 */
module.exports.getFastDeliveryCharge = async (request, response) => {
  try {
    const { locationId } = request.params;

    const fastDeliveryChargeData = await FastDeliveryChargeModel.findOne({
      locationId: locationId,
      isDeleted: false,
    });

    if (!fastDeliveryChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to get fast delivery charge data",
        data: null,
        charges: null,
      });
    }

    const charges = fastDeliveryChargeData.charges;
    let chargesLine = "";

    charges.forEach((charge, index) => {
      const { numOfCans, fastDeliveryCharge } = charge;
      let cansLabel = "";

      if (index === charges.length - 1) {
        cansLabel = `More than ${numOfCans} Cans`;
      } else {
        cansLabel = `${numOfCans} Can${numOfCans > 1 ? "s" : ""}`;
      }

      chargesLine += `${cansLabel} -> ₹${fastDeliveryCharge}\n`;
    });

    return response.status(200).json({
      success: true,
      message: "Fast delivery charge data retrieved successfully!",
      data: fastDeliveryChargeData,
      charges: chargesLine,
    });
  } catch (error) {
    console.log("Error at getFastDeliveryCharge => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to retrieve fast delivery charge data!",
      data: error,
      charges: null,
    });
  }
};

/**
 * This controller updates the Fast Delivery Charge data in the database.
 * @access      private
 * @url         PUT /api/v1/orders/update-fast-delivery-charge/:locationId
 */
module.exports.updateFastDeliveryCharge = async (request, response) => {
  try {
    const { locationId } = request.params;
    const { charges } = request.body;

    const updatedFastDeliveryChargeData =
      await FastDeliveryChargeModel.findOneAndUpdate(
        {
          locationId: locationId,
          isdeleted: false,
        },
        {
          $set: {
            charges: charges,
          },
        },
        { new: true }
      );

    if (!updatedFastDeliveryChargeData) {
      return response.status(404).json({
        success: false,
        message: "Fast delivery charge data not found",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Fast delivery charge data updated successfully!",
      data: updatedFastDeliveryChargeData,
    });
  } catch (error) {
    console.log("Error at updateFastDeliveryCharge => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update fast delivery charge data!",
      data: error,
    });
  }
};

/**
 * This controller updates the Fast Delivery Charge data in the database.
 * @access      private
 * @url         POST /api/v1/orders/fast-delivery-charge/:locationId
 */
module.exports.fastDeliveryCharge = async (request, response) => {
  try {
    const { locationId } = request.params;
    const { numOfCans } = request.body;

    const fastDeliveryChargeData = await FastDeliveryChargeModel.findOne({
      locationId: locationId,
      isDeleted: false,
    });

    if (!fastDeliveryChargeData) {
      return response.status(500).json({
        success: false,
        message: "Fast delivery charge data not found",
        data: null,
        charges: null,
      });
    }

    const charges = fastDeliveryChargeData.charges;
    const lastCharge = charges[charges.length - 1];
    let charge = null;
    let chargesLine = "";

    for (let i = 0; i < charges.length; i++) {
      const { numOfCans: cans, fastDeliveryCharge: deliveryCharge } =
        charges[i];
      if (numOfCans >= cans) {
        charge = deliveryCharge;
      }
      if (i === charges.length - 1) {
        chargesLine += `More than ${cans} Cans -> ₹${deliveryCharge}\n`;
      } else {
        chargesLine += `${cans} Can${
          cans > 1 ? "s" : ""
        } -> ₹${deliveryCharge}\n`;
      }
    }

    if (charge === null) {
      return response.status(500).json({
        success: false,
        message:
          "Fast delivery charge not found for the specified number of cans",
        data: null,
        charges: chargesLine,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Fast delivery charge calculated successfully!",
      fastDeliveryCharge: charge,
      charges: chargesLine,
    });
  } catch (error) {
    console.error(error);
    return response.status(500).json({
      success: false,
      message: "Error calculating fast delivery charge",
      error: error.message,
    });
  }
};

// "1 Can  -> ₹5\n2 Cans -> ₹6\n3 Cans -> ₹8\nMore than 3 Cans -> ₹10",
