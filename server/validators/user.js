module.exports = (UserSchema) => {
  console.log(this.name);
  UserSchema.pre("save", function (next) {
    if (this.name) {
      let userName = this.name.split(" ");
      userName = userName.map(
        (user) => user.charAt(0).toUpperCase() + user.slice(1)
      );
      this.name = userName.join(" ");
      next();
    }
    next();
  });
};
