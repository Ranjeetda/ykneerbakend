const MostPopularProductModel = require("../../models/most-popular");
const mongoose = require("mongoose");
const CartModel=require("../../models/cart")

/**
 * This controller adds a new most-popular product to the DB
 * @access    private
 * @url       POST /api/v1/most-popular-product
 */
module.exports.addMostPopularProduct = async (request, response) => {
  const { name, productId, locationId } = request.body;

  const mostPopularProduct = await MostPopularProductModel.create({
    name,
    productId,
    locationId,
  });

  if (!mostPopularProduct) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new testimonial slider image!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "Tastimonial Slider image created successfully!",
    data: mostPopularProduct,
  });
};

/**
 * This controller gets an array of testimonial images from DB
 * @access    private
 * @url       GET /api/v1/most-popular-product
 */
module.exports.getMostPopularProduct = async (request, response) => {
  var { locationId } = request.query;
  var mostPopularProduct 
  if(typeof locationId == 'undefined' || locationId == null || locationId == ''){
    locationId = '';
  }else{
  mostPopularProduct  = await MostPopularProductModel.find({
      locationId: locationId,
    })
  }
 

  if (!mostPopularProduct) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch value order slider images!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Value order image images fetched successfully!",
    data: mostPopularProduct,
  });
};

/**
 * This controller update the most popular product in DB
 * @access    private
 * @url       PUT api/v1/most-popular-product
 */
module.exports.updateMostPopularProduct = async (request, response) => {
  try {
    const { productId } = request.body;
    const { mostPopuparProductId } = request.params;

    const mostPopularProduct = await RefferalPageModel.findOneAndUpdate(
      { _id: mostPopuparProductId },
      { productId: productId }
    );

    return response.status(200).json({
      success: true,
      message: "Refferal page update successfully",
      data: mostPopularProduct,
    });
  } catch (error) {
    console.log("Error at get the refferal page from serve => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update the Refferal Page!",
      data: error,
    });
  }
};
