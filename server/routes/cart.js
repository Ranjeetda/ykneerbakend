const express = require("express");
const router = express.Router();
const {
  addToCart,
  updateCart,
  getCartById,
  emptyCart,
  removeFromCart,
  orderAgain,
  updateProductQuantity,
} = require("../controllers/cart/cart");
const { isAuthorizedUser } = require("../middlewares/authentication/auth");

router.post("/:cartId", addToCart);

router.put("/:cartId", updateCart);
// router.put("/:cartId/update", updateCart);

router.put("/:cartId/remove", removeFromCart);

router.put("/:cartId/empty", emptyCart);

router.get("/:cartId", getCartById);

router.post("/:cartId/order-again", orderAgain);
// router.post("/:cartId/repeat-order", orderAgain);

router.put("/:cartId/updateProductQuantity/:productId", updateProductQuantity);

module.exports = router;
