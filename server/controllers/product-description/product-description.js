const productDescriptionModel = require("../../models/productDescription");
const mongoose = require("mongoose");

/**
 * This controller adds a new product Description to the DB
 * @access    private
 * @url       POST /api/v1/product-description/:productId
 */
module.exports.addProductDescription = async (request, response) => {
  const { productId } = request.params;
  const { productTitle, unit, description, keyFeatures, Disclaimer } =
    request.body;

  const productDescription = await productDescriptionModel.create({
    productId,
    productTitle,
    // The model keeps these fields under "data"
    data: {
      Unit: unit,
      "Product Description": description,
      Features: keyFeatures,
      Disclaimer,
    },
  });

  if (!productDescription) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new product description!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "product description created successfully!",
    data: productDescription,
  });
};

/**
 * This controller gets a Product Description  from DB
 * @access    private
 * @url       GET /api/v1/product-description/:productId
 */
module.exports.getProductDescription = async (request, response) => {
  const { productId } = request.params;
  const productDescription = await productDescriptionModel.find({
    productId: productId,
  });

  if (!productDescription) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch Product Description!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Product Description fetched successfully!",
    data: productDescription,
  });
};
