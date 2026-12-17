const PopUpModel = require("../../models/pop-up");
const ErrorResponse = require("../../utils/errorResponse");
const logger = require("../../utils/logger");

exports.addPopUp = async (
  title,
  description,
  entityType,
  entityId,
  popUpType,
  imageLink = null,
  locationCode
) => {
  try {
    const popUp = await PopUpModel.create({
      title: title,
      description: description,
      entityType: entityType,
      entityId: entityId,
      popUpType: popUpType,
      imageLink: imageLink,
      locationCode: locationCode,
    });

    return popUp;
  } catch (error) {
    logger.error(
      `Server error at service/pop-up, Failed to create pop-up: ${error}`
    );

    throw new ErrorResponse(`Failed to create pop-up : ${error}`, 500);
  }
};
