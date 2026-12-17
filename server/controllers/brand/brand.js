const BrandModel = require("../../models/brand");
const mongoose = require('mongoose');

/**
 * This controller adds a particular brand to the DB
 * @access    private
 * @url       POST api/v1/brands
 */
module.exports.addBrand = async (request, response) => {
    const {
        name,
    } = request.body;

    const brand = await BrandModel.create({
        name,
    })

    if (!brand) {
        return response.status(500).json({
            success: false,
            message: "Failed to create a new brand!",
            data: null,
        });
    }
    return response.status(201).json({
        success: true,
        message: "Brand created successfully!",
        data: brand,
    });
}

/**
 * This controller gets all the brands
 * @access    private
 * @url       GET api/v1/brands
 */
module.exports.getBrands = async (request, response) => {

    const brands = await BrandModel.find({}).lean();

    if (!brands) {
        return response.status(404).json({
            success: false,
            message: "Failed to fetch brand names!",
            data: null,
        });
    }
    return response.status(200).json({
        success: true,
        message: "Brand names fetched successfully!",
        data: brands,
    });
}