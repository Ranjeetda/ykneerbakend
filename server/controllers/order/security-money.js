const mongoose = require("mongoose");
const ProductModel = require("../../models/product");
const UserModel = require("../../models/user");

/**
 * This controller calculates the total security money for an order
 * @access      public  role['USER']
 * @url         POST     api/v1/orders/total-security-money/:locationId/:userId
 */
module.exports.totalSecurityMoney = async (request, response) => {
  try {
    const { locationId, userId } = request.params;
    const { orderItems, isFirstOrder } = request.body;
    const user = await UserModel.findById(userId);
    let securityMoney = 0;
    let secureProductsText = "";

    if (!user.securityMoneyApplicable) {
      user.securityMoneyPaid = 0;
      user.secureProducts = [];
    } else {
      if (isFirstOrder === false) {
        const existingSecurityMoney = user.securityMoneyPaid;

        for (const item of orderItems) {
          let productId = Object.keys(item)[0];
          let numOfCans = Object.values(item)[0];
          let foundItems = false;

          for (const secureProduct of user.secureProducts) {
            if (
              secureProduct.product &&
              secureProduct.product._id &&
              secureProduct.product._id.toString() === productId
            ) {
              foundItems = true;

              if (secureProduct.numOfCans < numOfCans) {
                const product = await ProductModel.findOne({
                  _id: productId,
                  locationId,
                });
                const difference = numOfCans - secureProduct.numOfCans;
                const amount = difference * product.securityMoney;
                user.securityMoneyPaid += amount;
                secureProduct.numOfCans = numOfCans;
                secureProduct.amount = numOfCans * product.securityMoney;

                if (amount > 0) {
                  const productName = `${difference} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
                    }`;
                  const formattedAmount = `₹${amount}`;
                  secureProductsText += `${productName} -> ${formattedAmount}\n`;
                }
              }
              break;
            }
          }

          if (!foundItems) {
            const product = await ProductModel.findOne({
              _id: productId,
              locationId,
            });
            const amount = numOfCans * product.securityMoney;
            user.securityMoneyPaid += amount;
            user.secureProducts.push({
              product: {
                _id: productId
              },
              numOfCans,
              amount,
            });

            if (amount > 0) {
              const productName = `${numOfCans} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
                }`;
              const formattedAmount = `₹${amount}`;
              secureProductsText += `${productName} -> ${formattedAmount}\n`;
            }
          }
        }

        // Calculate the remaining security money after deducting the paid amount
        const remainingSecurityMoney =
          user.securityMoneyPaid - existingSecurityMoney;
        user.securityMoneyPaid =
          remainingSecurityMoney > 0 ? remainingSecurityMoney : 0;
        securityMoney = user.securityMoneyPaid;
      } else {
        // Calculate the security money for the first order
        for (const item of orderItems) {
          const productId = Object.keys(item)[0];
          const numOfCans = Object.values(item)[0];
          const product = await ProductModel.findOne({
            _id: productId,
            locationId,
          });
          const amount = numOfCans * product.securityMoney;
          securityMoney += amount;

          if (amount > 0) {
            const productName = `${numOfCans} ${product.brandName} ${numOfCans > 1 ? "Cans" : "Can"
              }`;
            const formattedAmount = `₹${amount}`;
            secureProductsText += `${productName} -> ${formattedAmount}\n`;
          }
        }
      }
    }

    // Remove the trailing \n character
    secureProductsText = secureProductsText.trim();

    return response.status(200).send({
      success: true,
      message: "Total security money calculated successfully!",
      totalSecurityMoney: securityMoney,
      secureProducts: secureProductsText,
    });
  } catch (error) {
    console.error(error);
    return response.status(400).json({
      success: false,
      message: "Error calculating total security money",
      error: error.message,
    });
  }
};
