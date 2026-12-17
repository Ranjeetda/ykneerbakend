const PopUpModel = require("../../models/pop-up");
const logger = require("../../utils/logger");

exports.getUserPopUps = async (request, response) => {
  try {
    const { userId } = request.params;
    //  console.log(userId);
    const popUps = await PopUpModel.find({
      entityType: "USER",
      entityId: userId,
    });

    return response.status(200).json({
      success: true,
      message: "User PopUps",
      data: popUps,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to get user pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to get user popups",
      data: error,
    });
  }
};

exports.getEmployeePopUps = async (request, response) => {
  try {
    const { employeeId } = request.params;

    const popUps = await PopUpModel.find({
      entityType: "EMPLOYEE",
      entityId: employeeId,
    });

    return response.status(200).json({
      success: true,
      message: "Employee PopUps",
      data: popUps,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to get employee pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to get employee popups",
      data: error,
    });
  }
};

exports.getLocationPopUps = async (request, response) => {
  try {
    const { locationId } = request.params;

    const popUps = await PopUpModel.find({
      entityType: "LOCATION",
      entityId: locationId,
    });

    return response.status(200).json({
      success: true,
      message: "Location PopUps",
      data: popUps,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to get location pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to get location popups",
      data: error,
    });
  }
};

exports.deleteEmployeesPopUps = async (request, response) => {
  try {
    const { employeeId } = request.params;

    await PopUpModel.deleteMany({
      entityType: "EMPLOYEE",
      entityId: employeeId,
    });
    return response.status(200).json({
      success: true,
      message: "Employee pop-ups removed ",
      data: null,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to delete employee pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to delete employee notifications",
      data: error,
    });
  }
};

exports.deleteUserPopUps = async (request, response) => {
  try {
    const { userId } = request.params;

    await PopUpModel.deleteMany({
      entityType: "USER",
      entityId: userId,
    });
    return response.status(200).json({
      success: true,
      message: "User pop-ups removed ",
      data: null,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to delete user pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to delete user notifications",
      data: error,
    });
  }
};

exports.deleteLocationPopUps = async (request, response) => {
  try {
    const { locationId } = request.params;

    await PopUpModel.deleteMany({
      entityType: "LOCATION",
      entityId: locationId,
    });
    return response.status(200).json({
      success: true,
      message: "User pop-ups removed ",
      data: null,
    });
  } catch (error) {
    logger.error(
      `Server error at pop-up/pop-up.js, failed to delete location pop-ups: ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to delete user notifications",
      data: error,
    });
  }
};

exports.deletePopUpById = async (request, response) => {
  try {
    const { popUpId } = request.params;

    const popUp = await PopUpModel.findOneAndDelete({
      _id: popUpId,
    });

    return response.status(200).json({
      success: true,
      message: "Successfully deleted pop-up",
      data: popUp,
    });
  } catch (error) {
    console.log(error);
    return response.status(200).json({
      success: false,
      message: "Failed to delete pop-up",
      data: error,
    });
  }
};

