module.exports = (LocationSchema) => {
  LocationSchema.pre("save", function (next) {
    if (this.name) {
      let locationName = this.name.split(" ");
      locationName = locationName.map(
        (location) => location.charAt(0).toUpperCase() + location.slice(1)
      );
      this.name = locationName.join(" ");
      next();
    }
    next();
  });
};
