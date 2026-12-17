const TestimonialModel = require("../../models/testimonials");
const TestimonialNewModel = require("../../models/testimonial-new");
const mongoose = require("mongoose");

/**
 * This controller adds a new testimonial slider image to the DB
 * @access    private
 * @url       POST /api/v1/testimonial
 */
module.exports.addTestimonialImage = async (request, response) => {
  const { name, rank, imageLink } = request.body;

  const testimonialImage = await TestimonialModel.create({
    name,
    rank,
    imageLink,
  });

  if (!testimonialImage) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new testimonial slider image!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "Tastimonial Slider image created successfully!",
    data: testimonialImage,
  });
};

/**
 * This controller gets an array of testimonial images from DB
 * @access    private
 * @url       GET /api/v1/testimonial
 */
module.exports.getTestimonialImage = async (request, response) => {
  const testimonialImage = await TestimonialModel.aggregate([
    { $sample: { size: 4 } },
  ]);

  if (!testimonialImage) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch value order slider images!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Value order image images fetched successfully!",
    data: testimonialImage,
  });
};

/**
 * This controller create a new testimonial in the DB
 * @access    private
 * @url       POST /api/v1/testimonial/testimonial-all
 */
module.exports.addTestimonialAllData = async (request, response, next) => {
  const { name, rank, profileImgLink, reviewDate, rating, reviewText } =
    request.body;

  const testimonialAllData = await TestimonialNewModel.create({
    name,
    rank,
    profileImgLink,
    reviewDate,
    rating,
    reviewText,
  });

  if (!testimonialAllData) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new testimonial details!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "Tastimonial fdetails with all data created successfully!",
    data: testimonialAllData,
  });
};

/**
 * This controller gets an array of testimonial data from DB randomly any 4
 * @access    private
 * @url       GET /api/v1/testimonial/get-testimonial-all
 */
module.exports.getTestimonialAllData = async (request, response) => {
  const testimonialAllData = await TestimonialNewModel.aggregate([
    { $sample: { size: 4 } },
  ]);

  if (!testimonialAllData) {
    return response.status(404).json({
      success: false,
      message: "Failed to Testimonial data!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Testimonial data fetched successfully!",
    data: testimonialAllData,
  });
};
