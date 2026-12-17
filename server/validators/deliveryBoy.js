module.exports = (DeliveryBoySchema) => {
  DeliveryBoySchema.pre("save", function (next) {
    if (this.name) {
      let employeeName = this.name.split(" ");
      employeeName = employeeName.map(
        (employee) => employee.charAt(0).toUpperCase() + employee.slice(1)
      );
      this.name = employeeName.join(" ");
      next();
    }
    next();
  });
};
