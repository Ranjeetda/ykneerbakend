module.exports = (ProductSchema) => {
  ProductSchema.pre("save", function (next) {
    if (this.brandName) {
      let productName = this.brandName.split(" ");
      productName = productName.map(
        (product) => product.charAt(0).toUpperCase() + product.slice(1)
      );
      this.brandName = productName.join(" ");
      next();
    }
    next();
  });
};
