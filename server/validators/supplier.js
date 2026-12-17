module.exports = (SupplierSchema) => {
  SupplierSchema.pre("save", function (next) {
    if (this.name) {
      let supplierName = this.name.split(" ");
      supplierName = supplierName.map(
        (supplier) => supplier.charAt(0).toUpperCase() + supplier.slice(1)
      );
      this.name = supplierName.join(" ");
      next();
    }
    next();
  });
};
