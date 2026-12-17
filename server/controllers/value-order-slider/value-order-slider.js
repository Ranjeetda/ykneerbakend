const ValueOrderSliderModel = require("../../models/value-offer-slider");
const mongoose = require("mongoose");

/**
 * This controller adds a value order slider image to the DB
 * @access    private
 * @url       POST /api/v1/value-order
 */
module.exports.addValueOrderImage = async (request, response) => {
  const { name, rank, imageLink, locationId } = request.body;

  const valueOrderSliderImage = await ValueOrderSliderModel.create({
    name,
    rank,
    imageLink,
    locationId,
  });

  if (!valueOrderSliderImage) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new Value order slider image!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "Value Order Slider image created successfully!",
    data: valueOrderSliderImage,
  });
};

/**
 * This controller gets an array of value order images
 * @access    private
 * @url       GET /api/v1/value-order
 */
module.exports.getValueOrderImages = async (request, response) => {
  var { locationId } = request.query;
  var valueOrderSliderImages;
  if (
    typeof locationId == "undefined" ||
    locationId == null ||
    locationId == ""
  ) {
    locationId = "";
  } else {
    valueOrderSliderImages = await ValueOrderSliderModel.find({
      locationId: locationId,
      isDeleted: false,
    }).lean();
  }

  if (!valueOrderSliderImages) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch value order slider images!",
      data: null,
    });
  }
  // Sort the images by the "rank" property
  valueOrderSliderImages.sort((a, b) => a.rank - b.rank);
  return response.status(200).json({
    success: true,
    message: "Value order image images fetched successfully!",
    data: valueOrderSliderImages,
  });
};
