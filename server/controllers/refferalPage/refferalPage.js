const RefferalPageModel = require("../../models/refferalPage");

/**
 * This controller adds refferal page coins and exchange rate to the DB
 * @access    private
 * @url       POST api/v1/refferalPage
 */
module.exports.createRefferalPage = async (request, response) => {
  try {
    const {
      successfullRefferalCoins,
      refferalCoinExchnageQuantity,
      refferalCoinExchnagePrice,
    } = request.body;

    const createRefferalPage = await RefferalPageModel.create({
      successfullRefferalCoins,
      refferalCoinExchnageQuantity,
      refferalCoinExchnagePrice,
    });

    if (!this.createRefferalPage) {
      return response.status(500).json({
        success: false,
        message: "Failed to create new refferalPage dynamic contains!",
        data: null,
      });
    }
    return response.status(201).json({
      success: true,
      message: "RefferalPage created successfully!",
      data: createRefferalPage,
    });
  } catch (error) {
    console.log("Server Error at create refferalPage => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create the Refferal Page!",
      data: error,
    });
  }
};

/**
 * This controller gets the refferal page dynamic details --> coins and exchange rate from server
 * @access    private
 * @url       GET api/v1/refferalPage
 */
module.exports.fetchRefferalPage = async (request, response) => {
  try {
    const fetchedRefferalPage = await RefferalPageModel.find().select({
      successfullRefferalCoins: 1,
      refferalCoinExchnageQuantity: 1,
      refferalCoinExchnagePrice: 1,
      refferalOfferImg: 1,
      _id: 0,
    });

    return response.status(200).json({
      success: true,
      message: "Refferal page fetch successfully",
      data: fetchedRefferalPage,
    });
  } catch (error) {
    console.log("Error at get the refferal page from serve => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get the Refferal Page!",
      data: error,
    });
  }
};

/**
 * This controller update the refferal page dynamic details --> coins and exchange rate from server
 * @access    private
 * @url       PUT api/v1/refferalPage
 */
module.exports.updateRefferalPage = async (request, response) => {
  try {
    const {
      successfullRefferalCoins,
      refferalCoinExchnageQuantity,
      refferalCoinExchnagePrice,
    } = request.body;

    const updateRefferalPage = await RefferalPageModel.findOneAndUpdate({
      successfullRefferalCoins: successfullRefferalCoins,
      refferalCoinExchnageQuantity: refferalCoinExchnageQuantity,
      refferalCoinExchnagePrice: refferalCoinExchnagePrice,
    });

    return response.status(200).json({
      success: true,
      message: "Refferal page update successfully",
      data: updateRefferalPage,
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
