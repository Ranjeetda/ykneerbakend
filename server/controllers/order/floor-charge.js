const FloorChargeModel = require("../../models/floor-charge");
const mongoose = require("mongoose");

/**
 * This controller create a new floor-charge data in DB
 * @access      private  role['LOCATION']
 * @url         POST     api/v1/orders/floor-charge/:locationId
 */
module.exports.createFloorCharge = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { startFloor, floorCharge } = request.body;

    let floorChargeData = await FloorChargeModel.create({
      startFloor: startFloor,
      floorCharge: floorCharge,
      locationId: locationId,
    });

    if (!floorChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to create floorChargeData",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "floorChargeData Created Successfully!",
      data: floorChargeData,
    });
  } catch (error) {
    console.log("Error at floorChargeData => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create floor charge data!",
      data: error,
    });
  }
};

/**
 * This controller create a new floor-charge data in DB
 * @access      public  role['LOCATION']
 * @url         GET     api/v1/orders/get-floor-charge/:locationId
 */
module.exports.fetchFloorCharge = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    let floorChargeData = await FloorChargeModel.findOne({
      locationId: String(locationId), // Convert locationId to string
      isDeleted: false,
    });

    if (!floorChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to get floor charge data",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Floor charge data fetched successfully!",
      data: floorChargeData,
    });
  } catch (error) {
    console.log("Error at fetchFloorCharge => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch floor charge data!",
      data: error,
    });
  }
};

/**
 * This controller create a new floor-charge data in DB
 * @access      public  role['LOCATION']
 * @url         PUT     api/v1/orders/update-floor-charge/:locationId
 */
module.exports.updateFloorCharge = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { startFloor, floorCharge } = request.body;

    let floorChargeData = await FloorChargeModel.findOneAndUpdate(
      {
        locationId: locationId,
        isDeleted: false,
      },
      {
        $set: {
          startFloor: startFloor,
          floorCharge: floorCharge,
        },
      },
      {
        new: true,
      }
    );

    if (!floorChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to update floor charge data",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "floor charge data update Successfully!",
      data: floorChargeData,
    });
  } catch (error) {
    console.log("Error at floorChargeData => Error: ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update floor charge data!",
      data: error,
    });
  }
};

/**
 * This controller calculate floor charge
 * @access      public  role['USER']
 * @url         POST     api/v1/orders/floor-charge/:locationId
 */
module.exports.floorCharge = async (request, response) => {
  try {
    const { locationId } = request.params;
    const { numOfFloors, numOfCans } = request.body;

    const floorChargeData = await FloorChargeModel.findOne({
      locationId,
    });

    if (!floorChargeData) {
      return response.status(404).json({
        success: false,
        message: "Floor charge data not found",
      });
    }

    const { startFloor, floorCharge } = floorChargeData;

    let calculatedFloorCharge = 0;

    if (numOfFloors >= startFloor) {
      calculatedFloorCharge = floorCharge * (numOfFloors - startFloor + 1);
    }

    calculatedFloorCharge = calculatedFloorCharge * numOfCans;

    return response.status(200).json({
      success: true,
      message: "Floor charge calculated successfully!",
      isFloorChargeApplicable: true,
      note: "Free delivery till 2nd floor. ₹3 per floor for each can is applicable beyond that.",
      charges: calculatedFloorCharge,
    });
  } catch (error) {
    console.error(error);
    return response.status(400).json({
      success: false,
      message: "Error calculating floor charge",
      error: error.message,
    });
  }
};
