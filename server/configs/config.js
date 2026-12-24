require("dotenv").config({
  path:
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : ".env.development",
});

const config = {
  PORT: process.env.PORT || 5001,

  DATABASE_URI: process.env.DATABASE_URI,
  JWT_AUTH_TOKEN: process.env.JWT_AUTH_TOKEN,
  JWT_EXPIRE: process.env.JWT_EXPIRE,

  //   SMS_TEMPLATE:

  //     "Welcome to WaterDrop. Your OTP is {#otp#}. This will expire within {#validity#} mins. rpDuo0gk+9a",
  SMS_TEMPLATE: "{#otp#}",

  OTP_EXPIRY: 10,
  // Fixed OTP for testing, no SMS is sent. Set DEFAULT_OTP= (empty) to use random OTPs by SMS.
  DEFAULT_OTP: process.env.DEFAULT_OTP ?? "1234",
  SMS_URL: process.env.SMS_URL,
  PER_MARGIN: 0,

  AWS_ACCESS_KEY: process.env.AWS_ACCESS_KEY,
  AWS_SECRET: process.env.AWS_SECRET,
  AWS_REGION: process.env.AWS_REGION,
  AWS_BUCKET: process.env.AWS_BUCKET,
  COMMISSION_PERCENT: process.env.COMMISSION_PERCENT,

  CASHFREE_APP_ID: process.env.CASHFREE_APP_ID,
  CASHFREE_SECRET_ID: process.env.CASHFREE_SECRET_ID,
  CASHFREE_X_API_VERSION: process.env.CASHFREE_X_API_VERSION,
  CASHFREE_URL: process.env.CASHFREE_URL,
  CASHFREE_DEVELOPER: process.env.CASHFREE_DEVELOPER,

  PAYTM_MID: process.env.MID,
  PAYTM_KEY: process.env.PAYTM_KEY,
  PAYTM_WEBSITE: process.env.WEBSITE,
  PAYTM_HOSTNAME: process.env.HOSTNAME,
  PAYTM_CALLBACK_URL: process.env.CALLBACK,
  PHONEPAY_URL: process.env.PHONEPAY_URL,
  MERCHANT_ID: process.env.MERCHANT_ID,
  SALT_KEY: process.env.SALT_KEY,
  PDF_OPTIONS: {
    //phantomPath:'/usr/bin/phantomjs',
    border: {
      top: "0",
      right: "0",
      bottom: "0",
      left: "0",
    },
    header: {
      height: "0.2in",
    },
    zoomFactor: "1",
    base: "file://" + process.cwd() + "/server/",
  },

  MIN_RATING: 2, //lower than this is considered bad rating,

  referralBonus: 500, //asdf
  FIRST_ORDER_DISCOUNT: 50, //50%

  //USER_ONBOARD_SMS:"Hey {#USER_NAME#}! \nI'm {#SUPPLIER_NAME#} from {#LOCATION_NAME#}, your daily water supplier \nNo need to call and remind me again for your next order \nBook your order from Waterdrop at any time \nLogin to the Waterdrop app, book your 1st Water can & Get 50% OFF on your first order up to ₹20 on a 20-liter water can.\nYour login details\nUser ID: {#PHONE#}\nPassword: {#PASSWORD#}( you can reset your password anytime)\nSupplier code: {#LOCATION_CODE#}\nHURRY, download the app now! \nApp link here\nRegards, {#SUPPLIER_NAME#}",
  USER_ONBOARD_SMS:
    "Hey {#USER_NAME#} !\n{#LOCATION_NAME#} has added you on YkNeer.\nHere is your login credentials\nUserId: {#PHONE#}\nPassword: {#PASSWORD#}\nDownload the app now !",
  PHONEPAY_URL: process.env.PHONEPAY_URL,
  MERCHANT_ID: process.env.MERCHANT_ID,
  SALT_KEY: process.env.SALT_KEY,
};

module.exports = config;
