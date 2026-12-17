const SliderModel = require("../../models/slider-image");
const mongoose = require('mongoose');

/**
 * This controller adds a carousel image to the DB
 * @access    private
 * @url       POST api/v1/sliders
 */
module.exports.addImage = async (request, response) => {
    const {
        name,
        rank,
        imageLink,
        link
    } = request.body;

    const sliderImage = await SliderModel.create({
        name,
        rank,
        imageLink,
        link
    })

    if (!sliderImage) {
        return response.status(500).json({
            success: false,
            message: "Failed to create a new Carousel image!",
            data: null,
        });
    }
    return response.status(201).json({
        success: true,
        message: "Carousel image created successfully!",
        data: sliderImage,
    });
}

/**
 * This controller gets an array of carousel images
 * @access    private
 * @url       POST api/v1/sliders
 */
module.exports.getImages = async (request, response) => {


    const carouselImages = await SliderModel.find({isDeleted: false}).lean().sort({rank:1});


    if (!carouselImages) {
        return response.status(404).json({
            success: false,
            message: "Failed to fetch Carousel images!",
            data: null,
        });
    }
    return response.status(200).json({
        success: true,
        message: "Carousel images fetched successfully!",
        data: carouselImages,
    });
}
