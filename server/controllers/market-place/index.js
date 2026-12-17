const LocationModel = require("../../models/location");
const UserModel = require("../../models/user");
const ProductModel = require("../../models/product");
const { getDistance, isValidLatitude } = require("geolib");

/**
 * This controller returns the list of locations which are delivering orders at that distance
 * @access    public
 * @role      USER
 * @url       GET   api/v1/market-place?lat=123&long=123
 */
module.exports.getLocationsForRadius = async (request, response, next) => {
  try {
    const { lat, long } = request.query;
    const allLocations = await LocationModel.find();
    let nearByLocations = [];

    allLocations.forEach(async (location) => {
      var distance = getDistance(
        { latitude: Number(lat), longitude: Number(long) },
        {
          latitude: Number(location.latitude),
          longitude: Number(location.longitude),
        }
      );

      if (distance < location.deliveredRadius) {
        let locationObj = {
          location: location,
          distance: distance,
        };
        nearByLocations.push(locationObj);
      }
    });

    for (let i = 0; i < nearByLocations.length; i++) {
      for (let i = 0; i < nearByLocations.length - 1; i++) {
        if (nearByLocations[i].distance > nearByLocations[i + 1].distance) {
          let tmp = nearByLocations[i];
          nearByLocations[i] = nearByLocations[i + 1];
          nearByLocations[i + 1] = tmp;
        }
      }
    }
    let result;
    let sortedLocations = [];
    let minVal = [];
    let combinedArry = [];
    nearByLocations.forEach((locationObj) => {
      sortedLocations.push(locationObj.location);
    });

    result = await Promise.all(
      sortedLocations.map(async (value) => {
        const products = await ProductModel.find({
          supplierId: value.supplierId,
        });
        let min = 500;
        Number(min);

        products.map(async (product) => {
          if (min > product.unitPrice) {
            min = product.unitPrice;
          }
          return min;
        });
        minVal.push(min);
      })
    );
    return response.status(200).json({
      success: true,
      message: "List of locations found successfully!",
      data: sortedLocations[0], //asdf2
    });
  } catch (error) {
    console.log(
      "Server error at getLocationsForRadius in market-place/index => Error : ",
      error
    );
  }
};
