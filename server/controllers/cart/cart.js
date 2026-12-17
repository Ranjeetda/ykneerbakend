const CartModel = require("../../models/cart");
const UserModel = require("../../models/user");
const ProductModel = require("../../models/product");
const { completedOrders } = require("../../services/order/order");
const { FIRST_ORDER_DISCOUNT } = require("../../configs/config");

/**
 * This controller add products to cart
 * @access      public
 * @role        USER
 * @url         POST  /api/v1/cart/:cartId
 */
module.exports.addToCart = async (request, response, next) => {
  try {
    const { cartId } = request.params;
    const { cartProducts } = request.body;

    const fetchedCart = await CartModel.findOne({ _id: cartId });
    const productsToBeAdded = fetchedCart.cartProducts;
    let isPresent = false;
    for (let i = 0; i < productsToBeAdded.length; i++) {
      if (productsToBeAdded[i].cartProductId == cartProducts.cartProductId) {
        productsToBeAdded[i].cartProductQty += cartProducts.cartProductQty;
        isPresent = true;
      }
    }

    if (isPresent === false) {
      productsToBeAdded.push(cartProducts);
    }

    const updatedCart = await CartModel.findOneAndUpdate(
      { _id: cartId },
      {
        $set: { cartProducts: productsToBeAdded },
      },
      {
        new: true,
      }
    );

    if (!updatedCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to update cart!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Added To Your Cart Successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log("Server Error at addToCart in cart/cart.js => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add Product to cart!",
      data: error,
    });
  }
};

/**
 * This controller updates the cart with the products of an order
 * @access    public
 * @role      USER
 * @url       POST    /api/v1/cart/:cartId/order-again
 */
module.exports.orderAgain = async (request, response, next) => {
  try {
    const { cartId } = request.params;
    const { cartProducts, locationId } = request.body;

    for (let i = 0; i < cartProducts.length; i++) {
      const fetchedProduct = await ProductModel.findOne({
        _id: cartProducts[i].cartProductId,
      });

      if (fetchedProduct.isDeleted === true) {
        return response.status(500).json({
          success: false,
          message: "Failed to update cart!",
          data: null,
        });
      }

      if (fetchedProduct.locationId.toString() !== locationId) {
        return response.status(500).json({
          success: false,
          message:
            "Failed to update cart! Product is not available in current location",
          data: null,
        });
      }
    }

    const updatedCart = await CartModel.findOneAndUpdate(
      { _id: cartId },
      {
        $set: { cartProducts: cartProducts },
      },
      {
        new: true,
      }
    );

    if (!updatedCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to update cart!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Added To Your Cart Successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log("Server Error at addToCart in cart/cart.js => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add Product to cart!",
      data: error,
    });
  }
};

/**
 * This controller fetches the cart by cartId
 * @access      public
 * @role        USER
 * @url         GET  /api/v1/cart/:cartId
 */
module.exports.getCartById = async (request, response, next) => {
  try {
    const { cartId } = request.params;

    const user = await UserModel.findOne({
      cart: cartId,
    }).select("_id");

    // console.log(user);
    // fetching cart
    const fetchedCart = await CartModel.findOne({ _id: cartId }).populate(
      "cartProducts.cartProductId"
    );
    if (!fetchedCart) {
      return response.status(404).json({
        success: false,
        message: "This CartId Does Not exist!",
        data: null,
      });
    }

    const updatedItems = [];
    for (let i = 0; i < fetchedCart.cartProducts.length; i++) {
      if (fetchedCart.cartProducts[i].cartProductId.isDeleted === false) {
        updatedItems.push(fetchedCart.cartProducts[i]);
      }
    }
    let updatedCart;
    updatedCart = await CartModel.findOneAndUpdate(
      { _id: cartId },
      {
        $set: {
          cartProducts: updatedItems,
        },
      },
      { new: true }
    ).populate("cartProducts.cartProductId");

    /*  if (!(await completedOrders(user._id))) {
      updatedCart = await CartModel.findOneAndUpdate(
        {
          _id: cartId,
        },
        {
          isFirstOrder: true,
          discountPercentage: FIRST_ORDER_DISCOUNT,
        },
        { new: true }
      ).populate("cartProducts.cartProductId");
    }*/

    return response.status(200).json({
      success: true,
      message: "Cart Founded successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log(
      "Server Error at getCartById in cart/cart.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Cart!",
      data: null,
    });
  }
};

/**
 * This controller empties the fetched the cart
 * @access      public
 * @role        USER
 * @url         PUT  /api/v1/cart/:cartId/empty
 */
module.exports.emptyCart = async (request, response, next) => {
  try {
    const { cartId } = request.params;

    // setting subtotal of cart to 0 and removing all the items from the cart
    const emptiedCart = await CartModel.findByIdAndUpdate(
      { _id: cartId },
      {
        $set: {
          cartProducts: [],
        },
      },
      {
        new: true,
      }
    );
    if (!emptiedCart) {
      return response.status(404).json({
        success: false,
        message: "Cart Does Not exist!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Cart Emptied Successfully!",
      data: emptiedCart,
    });
  } catch (error) {
    console.log("Server Error at emptyCart in cart/cart.js => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to empty Cart!",
      data: null,
    });
  }
};

/**
 * This controllers updates the items in the cart
 * @access    public
 * @role      USER
 * @url       PUT   /api/v1/cart/:cartId
 */
module.exports.updateCart = async (request, response, next) => {
  try {
    const { cartId } = request.params;
    const { cartProducts } = request.body;

    const updatedCart = await CartModel.findOneAndUpdate(
      { _id: cartId },
      {
        $set: { cartProducts: cartProducts },
      },
      {
        new: true,
      }
    );

    if (!updatedCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to update cart!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Added To Your Cart Successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log("Server Error at addToCart in cart/cart.js => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update cart!",
      data: error,
    });
  }
};

/**
 * This controller removes the said product from the cart
 * @access      public
 * @role        USER
 * @url         PUT     api/v1/carts/:cartId/remove
 */
module.exports.removeFromCart = async (request, response, next) => {
  try {
    const { cartId } = request.params;
    const { cartProducts } = request.body;

    const fetchedCart = await CartModel.findOne({ _id: cartId });
    const allProducts = fetchedCart.cartProducts;
    // let isPresent = false;
    for (let i = 0; i < allProducts.length; i++) {
      if (allProducts[i].cartProductId == cartProducts.cartProductId) {
        allProducts[i].cartProductQty = cartProducts.cartProductQty;
      }
    }

    if (cartProducts.cartProductQty === 0) {
      allProducts.pop(cartProducts);
    }

    const updatedCart = await CartModel.findOneAndUpdate(
      { _id: cartId },
      {
        // $pull: { cartProducts: cartProducts },
        // $set: { [`cartProducts.${cartProducts}`]: 1 },
        $set: { cartProducts: allProducts },
      },

      {
        new: true,
      }
    );

    if (!updatedCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to update cart!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Product Removed From Your Cart Successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log("Server Error at addToCart in cart/cart.js => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to remove Product from cart!",
      data: error,
    });
  }
};

/**
 * This controllers updates the product count in the cart
 * @access    public
 * @role      USER
 * @url       PUT   /api/v1/cart/:cartId/updateProductQuantity/:productId
 */
module.exports.updateProductQuantity = async (request, response) => {
  try {
    const { cartId, productId } = request.params;
    const { newQuantity } = request.body;

    if (newQuantity < 0) {
      return response.status(400).json({
        success: false,
        message: "Invalid product count!",
        data: null,
      });
    }

    const updateQuery = newQuantity === 0
      ? {
        $pull: {
          cartProducts: { cartProductId: productId }
        }
      }
      : {
        $set: {
          'cartProducts.$.cartProductQty': newQuantity,
        },
      };

    const updatedCart = await CartModel.findOneAndUpdate(
      {
        _id: cartId,
        'cartProducts.cartProductId': productId,
      },
      updateQuery,
      {
        new: true,
      }
    );

    if (!updatedCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to update cart!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: newQuantity === 0 ? "Product removed from cart successfully" : "Product count updated successfully",
      data: updatedCart,
    });
  } catch (error) {
    console.log("Server Error at updateProductQuantity => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update cart!",
      data: error,
    });
  }
};
