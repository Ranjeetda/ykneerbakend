// import framework
const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const moment = require("moment-timezone");

//import security packages
const mongoSanitize = require("express-mongo-sanitize");
const helmet = require("helmet");
const xss = require("xss-clean");
const hpp = require("hpp");
const logger = require("./server/utils/logger");

// import configs
const config = require("./server/configs/config");
require("./server/configs/db.config");

//firebase init
const initFirebase = require("./server/services/push-notification/init-firebase");
initFirebase();

//init cron-jobs
const initCron = require("./server/cron-jobs/cron");
initCron();

// import routes
const AuthRouter = require("./server/routes/authentication");
const LocationRouter = require("./server/routes/location");
const OrderRouter = require("./server/routes/order");
const ReviewRouter = require("./server/routes/review");
const productRouter = require("./server/routes/product");
const DeliveryBoyRouter = require("./server/routes/deliveryBoy");
const UserRouter = require("./server/routes/user");
const StatisticsRouter = require("./server/routes/statistics");
const CartRouter = require("./server/routes/cart");
const PaymentRouter = require("./server/routes/payment");
const ImageRouter = require("./server/routes/image");
const supportRouter = require("./server/routes/support");
const TransactionRouter = require("./server/routes/transaction");
const PopUpRouter = require("./server/routes/pop-up");
const SliderRouter = require("./server/routes/slider");
const BrandRouter = require("./server/routes/brand");
const MarketPlaceRouter = require("./server/routes/market-place");
const AppReviewRouter = require("./server/routes/appReview");
const AppUpdateRouter = require("./server/routes/app-update");
const CouponRouter = require("./server/routes/coupon");
const RefferalPage = require("./server/routes/reffaralPage");
const ValueOrderSliderImage = require("./server/routes/value-order");
const TestimonialImage = require("./server/routes/testimonials");
const MostPopularProduct = require("./server/routes/most-popular");
const UpdateNotification = require("./server/routes/notifications");
const ComboOffer = require("./server/routes/combo-offer");
const CancellationPolicy = require("./server/routes/cancellation-policy");
const CanReturnPolicy = require("./server/routes/can-return-policy");
const CanReturnPolicyOnly = require("./server/routes/can-return-policy-only");
const ProductDescription = require("./server/routes/product-description");
const SecurityMoneyAndCansReturnPolicy = require("./server/routes/security-monay-can-return-policy");
//const DashboardRouter = require("./server/routes/dashboard");

const OtpLess = require("./server/routes/otpless");
const productReview = require('./server/routes/productReview');
const event = require('./server/routes/event');
// initializing the application
const app = express();
const upload = multer();
app.use(express.json());
app.use(cors());

// log requests
if (process.env.NODE_ENV === "development") {
  const morgan = require("morgan");
  app.use(morgan("tiny"));
}

// Express 5 makes req.query read-only, but the sanitizers below overwrite it
app.use((req, res, next) => {
  Object.defineProperty(req, "query", {
    value: { ...req.query },
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
});

// Sanitizes input data, prevents NoSQL injection
app.use(mongoSanitize());

// set security headers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// Prevent XSS attacks
app.use(xss());

// prevents HTTP param pollution
app.use(hpp());

// routes
app.use("/api/v1/auth", AuthRouter);
app.use("/api/v1/locations", LocationRouter);
app.use("/api/v1/users", UserRouter);
app.use("/api/v1/orders", OrderRouter);
app.use("/api/v1/reviews", ReviewRouter);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/employees", DeliveryBoyRouter);
app.use("/api/v1/statistics", StatisticsRouter);
app.use("/api/v1/carts", CartRouter);
app.use("/api/v1/payments", PaymentRouter);
app.use("/api/v1/images", ImageRouter);
app.use("/api/v1/support", supportRouter);
app.use("/api/v1/transaction", TransactionRouter);
app.use("/api/v1/pop-up", PopUpRouter);
app.use("/api/v1/sliders", SliderRouter);
app.use("/api/v1/brands", BrandRouter);
app.use("/api/v1/market-place", MarketPlaceRouter);
app.use("/api/v1/appReview", AppReviewRouter);
app.use("/api/v1/app-update", AppUpdateRouter);
app.use("/api/v1/coupons", CouponRouter);
app.use("/api/v1/combo-offer", ComboOffer);

app.use("/api/v1/refferalPage", RefferalPage);
app.use("/api/v1/value-order", ValueOrderSliderImage);
app.use("/api/v1/testimonial", TestimonialImage);
app.use("/api/v1/most-popular-product", MostPopularProduct);
app.use("/api/v1/setNotification", UpdateNotification);
app.use("/api/v1/cancellation-policy", CancellationPolicy);
app.use("/api/v1/can-return-policy", CanReturnPolicy);
app.use("/api/v1/can-return-policy-only", CanReturnPolicyOnly);
app.use("/api/v1/product-description", ProductDescription);
//app.use("/api/v1/dashboard", DashboardRouter);
app.use("/api/v1/securityandcanretrunpolicy", SecurityMoneyAndCansReturnPolicy);

app.use("/api/v1/otpless", OtpLess);

app.use("/api/v1/productReview", productReview);
app.use("/api/v1/event", event);

app.get("/", (request, response) => {
  response.status(200).send("YkNeer Server!");
});

logger.info(`Server Time IST : ${moment().utcOffset("+05:30").format()}`);
console.log(`Server Time UTC :  ${moment().toISOString()}`);

//custom 404 page/
app.use(function (req, res) {
  res.type("application/json");
  res.status(404);
  res.send({ success: false, message: "404 Route Not Found", data: null });
});



// custom server Error
app.use(function (err, req, res, next) {
  res.type("application/json");
  res.status(500);
  res.json({ success: false, message: "500 Server Error", data: null });
  logger.error(err.stack);
});

const missing = [
  "DATABASE_URI",
  "JWT_AUTH_TOKEN",
  "SMS_URL",
  "AWS_ACCESS_KEY",
  "AWS_SECRET",
  "AWS_REGION",
  "AWS_BUCKET",
].filter((name) => !process.env[name]);
if (missing.length) {
  logger.error(`Missing environment variables: ${missing.join(", ")}`);
}

const PORT = process.env.PORT || 5001;
const server = app.listen(
  PORT,
  // "192.168.29.127",
  // "192.168.0.200",
  logger.info(`Server running on port ${PORT} `)
);

process.on("unhandledRejection", (err, promise) => {
  logger.error(`Error: ${err.message}`);
  server.close(() => process.exit(1));
});
