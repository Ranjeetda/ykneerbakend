const express = require("express");
const router = express.Router();
const {
  addProduct,
  getIndividualLocationProducts,
  getProductById,
  deleteProductById,
  updateProduct,
  searchBrand,
  minPrice,
  getIndividualLocationProductsWithCart,
  getRecommendedProducts,
} = require("../controllers/product/product");
const { isAuthorizedSupplier } = require("../middlewares/authentication/auth");

router.post("/search-brand", searchBrand);
router.post("/", addProduct);

// code add to get min price (Junaid)
router.get("/minPrice/:supplierId", minPrice)

router.put("/:productId", updateProduct);

router.get("/:productId", getProductById);

//router.get("/locations/:locationId", getIndividualLocationProducts);
router.get("/location/:locationId", getIndividualLocationProducts);

router.get("/getIndividualLocationProductsWithCart/:locationId/:cartId", getIndividualLocationProductsWithCart)  //qwerty
router.post("/recomended/:locationId/:cartId", getRecommendedProducts)  //qwerty

router.delete("/:productId", deleteProductById);

module.exports = router;
