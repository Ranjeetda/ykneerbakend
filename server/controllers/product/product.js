const ProductModel = require("../../models/product");
const { getImageLink, getProductCode } = require("../image/image");
const OrderModal = require("../../models/order");
///qwerty
const CartModel = require("../../models/cart");
////

/**
 * This controller adds a new product to individual location
 * @access public, role["LOCATION"]
 * @url POST  api/v1/product/
 */

module.exports.addProduct = async (request, response, next) => {
  try {
    const {
      brandName,
      type,
      quantityAvailable,
      bottlesPerPack,
      qtyInLiters,
      minimumCans,
      unitPrice,
      unitCostPrice,
      currency,
      pHValue,
      waterType,
      threshold,
      floorDependentCharges,
      fromFloor,
      isWaterChilled,
      isGeneralProduct,
      floorCharges,
      securityMoney,
      isDispenser,
      isDispenserAutomatic,
      isInPack,
      supplierId,
      locationId,
      quantity,
    } = request.body;

    // get the appropriate code of product based on product criteria
    const productCode = await getProductCode(
      brandName,
      type,
      qtyInLiters,
      isWaterChilled,
      isInPack,
      isGeneralProduct,
      isDispenser,
      isDispenserAutomatic,
      response
    );

    const imageLink = await getImageLink(productCode, response);

    // let x = 5;
    // Number(x)
    // let Price = 0;
    // Number(Price)
    // Number(unitPrice)
    // Price = (unitPrice - 0) + (x - 0);  // code add to increase Unitprice by 5

    const createdProduct = await ProductModel.create({
      brandName,
      type,
      quantityAvailable,
      bottlesPerPack,
      qtyInLiters,
      minimumCans,
      pHValue,
      waterType,
      // unitPrice: Price,
      unitPrice,
      unitCostPrice,
      threshold,
      floorDependentCharges,
      fromFloor,
      isGeneralProduct,
      isWaterChilled,
      floorCharges,
      securityMoney,
      quantity,
      isDispenser,
      isDispenserAutomatic,
      isInPack,
      imageLink,
      supplierId,
      locationId,
      productCode,
      currency,
    });

    if (!createdProduct) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new Product!",
        data: null,
      });
    }

    return response.status(201).json({
      success: true,
      message: "Product created successfully!",
      data: createdProduct,
    });
  } catch (error) {
    console.log(
      "Server Error at addProduct in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add Product!",
      data: error,
    });
  }
};

/**
 * This controller gets all the products of a individual location
 * @access public,  role["LOCATION","EMPLOYEE"]
 * @url GET api/v1/product/location/:locationId
 */

////qwerty
module.exports.getIndividualLocationProductsWithCart = async (
  request,
  response,
  next
) => {
  try {
    //   const { locationId, cartId } = request.query;
    // let locationId='6220eaebf1c77b3129b9f561'
    //  let cartId='6220eeaff1c77b3129b9f57b'

    const cartDetails = await CartModel.find({ _id: request.params.cartId });

    const fetchedProducts = await ProductModel.find({
      locationId: request.params.locationId,
      isDeleted: false,
    }).sort({
      createdAt: -1,
    });

    if (!fetchedProducts) {
      return response.status(404).json({
        success: false,
        message: "No Products Found with this locationId",
        data: fetchedProducts,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Products found successfully!",
      data: fetchedProducts,
      cartDetails,
    });
  } catch (error) {
    console.log(
      "Server Error at getIndividualLocationProductsWithCart in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Products!",
      data: error,
    });
  }
};

////

module.exports.getIndividualLocationProducts = async (
  request,
  response,
  next
) => {
  try {
    //
    //let cartId='6220eeaff1c77b3129b9f57b';
    //let locationId='6220eaebf1c77b3129b9f561'

    //const { cartId, locationId } = request.body;
    //
    // const { cartId } = request.params;
    // const fetchedCart = await CartModel.findOne({ _id: cartId });
    // const productsToBeAdded = fetchedCart.cartProducts;
    const { locationId } = request.params;

    const fetchedProducts = await ProductModel.find({
      locationId: locationId,
      isDeleted: false,
    }).sort({
      createdAt: -1,
    });

    if (!fetchedProducts) {
      return response.status(404).json({
        success: false,
        message: "No Products Found with this locationId",
        data: fetchedProducts,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Products found successfully!",
      data: fetchedProducts,
    });
  } catch (error) {
    console.log(
      "Server Error at getIndividualLocationProducts in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Products!",
      data: error,
    });
  }
};

/**
 * This controller fetches details of individual product by Id
 * @access  public, role["USER","EMPLOYEE","LOCATION"]
 * @url GET api/v1/product/:productId
 */
module.exports.getProductById = async (request, response, next) => {
  try {
    const { productId } = request.params;

    const fetchedProduct = await ProductModel.findOne({
      _id: productId,
      isDeleted: false,
    });

    if (!fetchedProduct) {
      return response.status(404).json({
        success: false,
        message: "Product Not Found!",
        data: fetchedProduct,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Product found successfully!",
      data: fetchedProduct,
    });
  } catch (error) {
    console.log(
      "Server Error at getProductById in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Product!",
      data: error,
    });
  }
};

/**
 * This controllers deletes the individual products by productId
 * @access  public  role["LOCATION"]
 * @url DELETE  api/v1/product/:productId
 */
module.exports.deleteProductById = async (request, response, next) => {
  try {
    const { productId } = request.params;

    /// code added
    // const { orderId } = request.params;
    // const updatedOrder = await OrderModal.findOne({ _id: orderId });

    // if (updatedOrder.status === "DELIVERED") {
    //   return response.status(400).json({
    //     success: false,
    //     message: "Cannot cancel this order as its already been delivered!",
    //     data: null,
    //   });
    // }

    // updatedOrder.status = "CANCELLED";

    // if (!updatedOrder) {
    //   return response.status(404).json({
    //     success: false,
    //     message: "Failed to find order or orderId does not exists!",
    //     data: null,
    //   });
    // }

    // let creditAmount = 0;
    // if (updatedOrder.paymentType === "UPI") {
    //   creditAmount = updatedOrder.orderAmount;
    // } else if (updatedOrder.walletMoneyUsed > 0) {
    //   creditAmount =
    //     updatedOrder.walletMoneyUsed + updatedOrder.finalPaymentAmount;
    // }

    // const updatedUser = await UserModel.findOneAndUpdate(
    //   { _id: updatedOrder.userId },
    //   {
    //     $inc: {
    //       wallet: creditAmount,
    //     },
    //   },
    //   {
    //     new: true,
    //   }
    // );

    // if (!updatedUser) {
    //   return response.status(404).json({
    //     success: false,
    //     message: "Failed to find user or user does not exists!",
    //     data: null,
    //   });
    // }

    /////////
    //  removing product from Product collection

    const productDeleted = await ProductModel.findOneAndUpdate(
      { _id: productId },
      {
        $set: {
          isDeleted: true,
        },
      }
    );

    if (!productDeleted) {
      return response.status(500).json({
        success: false,
        message: "Failed to delete the product or product not found!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Deleted Successfully!",
      data: null,
    });
  } catch (error) {
    console.log(
      "Server Error at deleteProductById in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to delete Product!",
      data: error,
    });
  }
};

module.exports.updateProduct = async (request, response, next) => {
  try {
    const { productId } = request.params;
    const {
      brandName,
      type,
      quantityAvailable,
      bottlesPerPack,
      minimumCans,
      qtyInLiters,
      unitPrice,
      unitCostPrice,
      threshold,
      floorDependentCharges,
      fromFloor,
      isWaterChilled,
      floorCharges,
      securityMoney,
      isDispenser,
      isGeneralProduct,
      isDispenserAutomatic,
      isInPack,
      quantity,
    } = request.body;

    // get the appropriate code of product based on product criteria
    const productCode = await getProductCode(
      brandName,
      type,
      qtyInLiters,
      isWaterChilled,
      isInPack,
      isGeneralProduct,
      isDispenser,
      isDispenserAutomatic,
      response
    );

    const imageLink = await getImageLink(productCode, response);

    const productUpdated = await ProductModel.findOneAndUpdate(
      { _id: productId },
      {
        $set: {
          brandName,
          type,
          quantityAvailable,
          inStockQuantity: quantityAvailable, //
          bottlesPerPack,
          minimumCans,
          qtyInLiters,
          unitPrice,
          threshold,
          unitCostPrice,
          floorDependentCharges,
          fromFloor,
          isGeneralProduct,
          isWaterChilled,
          floorCharges,
          securityMoney,
          isDispenser,
          isDispenserAutomatic,
          isInPack,
          quantity,
          imageLink,
          productCode,
        },
      },
      { new: true }
    );

    if (!productUpdated) {
      return response.status(404).json({
        success: false,
        message: "Failed to update the product or product not found!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Updated Successfully!",
      data: productUpdated,
    });
  } catch (error) {
    console.log(
      "Server Error at updateProduct in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update Product!",
      data: error,
    });
  }
};

/**
 * This controllers deletes the individual products by productId
 * @access  public  role["LOCATION"]
 * @url POST  api/v1/products/search-brand
 */
module.exports.searchBrand = async (request, response, next) => {
  try {
    const { locationId, searchQuery } = request.body;
    const brandName = new RegExp("^" + searchQuery);
    const products = await ProductModel.find({
      locationId: locationId,
      brandName: { $regex: brandName },
    });

    return response.status(200).json({
      success: true,
      message: "Product Found Successfully!",
      data: products,
    });
  } catch (error) {
    console.log(
      "Server Error at searchBrand in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to search Brand!",
      data: error,
    });
  }
};

module.exports.updateCostOfProduct = async (request, response, next) => {
  try {
    const allProducts = await ProductModel.find({});
    let x = 0;
    Number(x);
    allProducts.map(async (price) => {
      x = price.unitPrice + 5;
      await ProductModel.findOneAndUpdate(
        { _id: price._id },
        {
          $set: {
            unitPrice: x,
          },
        }
      );
    });

    return response.status(200).json({
      success: true,
      message: "Product Price increased Successfully!",
    });
  } catch (error) {
    console.log(
      "Server Error at updateCostOfProduct in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update",
      data: error,
    });
  }
};

module.exports.minPrice = async (request, response, next) => {
  try {
    const { supplierId } = request.params;
    const products = await ProductModel.find({
      supplierId: supplierId,
    });
    let min = 100;
    Number(min);
    products.map(async (product) => {
      if (min > product.unitPrice) {
        min = product.unitPrice;
      }
    });
    return response.status(200).json({
      success: true,
      message: "minimum price send Successfully!",
      data: min,
    });
  } catch (error) {
    console.log(
      "Server Error at searchBrand in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to search Brand!",
      data: error,
    });
  }
};



/**
 * This controller gets all the products of a individual location
 * @access public,  role["LOCATION","EMPLOYEE"]
 * @url GET api/v1/product/recomended/:locationId?orderProduct=[]
 */

////qwerty
module.exports.getRecommendedProducts = async (request, response, next) => {
  try {
    const cartDetails = await CartModel.find({ _id: request.params.cartId });
    const orderProduct = request.body.orderProduct;
    const fetchedProducts = await ProductModel.find({
      locationId: request.params.locationId,
      isDeleted: false,
    }).sort({
      createdAt: -1,
    });

    if (!fetchedProducts) {
      return response.status(404).json({
        success: false,
        message: "No Products Found with this locationId",
        data: fetchedProducts,
      });
    }


    const result = fetchedProducts.filter(prd => {
      const prdIdString = String(prd._id);
      return !orderProduct.includes(prdIdString);
    });


    return response.status(200).json({
      success: true,
      message: "Products found successfully!",
      data: result,
      cartDetails,
    });
  } catch (error) {
    console.log(
      "Server Error at getIndividualLocationProductsWithCart in product/product => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Products!",
      data: error,
    });
  }
};
