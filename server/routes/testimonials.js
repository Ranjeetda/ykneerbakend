const express = require("express");
const router = express.Router();

const {
  addTestimonialImage,
  getTestimonialImage,
  addTestimonialAllData,
  getTestimonialAllData,
} = require("../controllers/testimonials/testimonial");

router.post("/", addTestimonialImage);
router.get("/images", getTestimonialImage);

//new-router
router.post("/testimonial-all", addTestimonialAllData);
router.get("/get-testimonial-all", getTestimonialAllData);

module.exports = router;
