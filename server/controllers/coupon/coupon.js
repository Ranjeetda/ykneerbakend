const CouponModel = require("../../models/coupon");
const RechargeWalletCouponModel = require("../../models/recharge-wallet-coupon");
const UserModel = require("../../models/user");
const mongoose = require("mongoose");

module.exports.addCoupon = async (request, response, next) => {
  try {
    const {
      couponCode,
      description,
      couponType,
      userId,
      discountPercent,
      discountAmount,
      maxDiscount,
      minOrderAmount,
      isUsed,
      expiryDate,
    } = request.body;

    let convertedExpiryDate;
    if (expiryDate) {
      const UTCdate = new Date(expiryDate);
      UTCdate.setUTCHours(18, 30, 0, 0);
      convertedExpiryDate = UTCdate.toISOString();
    }

    const coupon = await CouponModel.create({
      couponCode: couponCode,
      description: description,
      couponType: couponType,
      userId: userId,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      maxDiscount: maxDiscount,
      minOrderAmount: minOrderAmount,
      expiryDate: convertedExpiryDate,
    });

    if (!coupon) {
      return response.status(500).json({
        success: false,
        message: "Failed to create coupon",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Coupon Created Successfully!",
      data: coupon,
    });
  } catch (error) {
    console.log("Error at addCoupon in coupon/coupon => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create coupon",
      data: null,
    });
  }
};

module.exports.getCoupon = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { couponId, orderAmount } = request.body;

    const user = await UserModel.findById(userId);
    if (user && user.usedCouponCode === true) {
      return response.status(400).json({
        success: false,
        message: "Coupon code not valid or expire!!",
        data: null,
      });
    }

    const coupon = await CouponModel.findOne({
      _id: couponId,
      // minOrderAmount: { $lte: orderAmount },
    });

    if (!coupon || coupon.isUsed === true) {
      return response.status(400).json({
        success: false,
        message: "Coupon not available",
        data: null,
      });
    }

    // one bug --> major date- 28/04/2023 by Subhajit

    await UserModel.findByIdAndUpdate(userId, { usedCouponCode: true });
    await CouponModel.findByIdAndUpdate(couponId, { isUsed: true });
    await CouponModel.updateMany({ userId: userId }, { isUsed: true });

    return response.status(200).json({
      success: true,
      message: "Coupon Used Successfully!",
      couponId: coupon._id,
      discountAmount: coupon.discountAmount,
    });
  } catch (error) {
    console.log("Error at getCoupon in coupon/coupon => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch coupons",
      data: null,
    });
  }
};

module.exports.getAllCouponsOfUser = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const userIdObjectId = new mongoose.Types.ObjectId(userId);

    const coupon = await CouponModel.find({
      userId: userIdObjectId,
      isDeleted: false,
      isUsed: false,
      expiryDate: { $gte: new Date() },
    });

    if (!coupon || this.getAllCouponsOfUser.length === 0) {
      return response.status(400).json({
        success: false,
        message: "Coupon not available",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Coupon Fetch Successfully!",
      data: coupon,
    });
  } catch (error) {
    console.log("Error at getCoupon in coupon/coupon => Error : ", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch coupons",
      data: null,
    });
  }
};

module.exports.rechargeWalletCoupon = async (request, response, next) => {
  try {
    const { couponName, amount, description, getExtraMoney } = request.body;

    const rechargeWallet = await RechargeWalletCouponModel.create({
      couponName: couponName,
      amount: amount,
      description: description,
      getExtraMoney: getExtraMoney,
    });

    if (!rechargeWallet) {
      return response.status(400).json({
        success: false,
        message: "Failed to create recharge Wallet coupon",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "recharge Wallet coupon created successfully!",
      data: rechargeWallet,
    });
  } catch (error) {
    console.log(
      "Error at rechargeWalletCoupon in addMoneyDiscount/coupon => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to create rechargeWalletCoupon",
      data: null,
    });
  }
};

module.exports.getWalletDiscountCoupon = async (request, response, next) => {
  try {
    const rechargeWallet = await RechargeWalletCouponModel.find({
      isDeleted: false,
    }).sort({ amount: 1 });

    if (!rechargeWallet) {
      return response.status(400).json({
        success: false,
        message: "wallet add money discount coupon not available",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "All wallet add money coupon fetch Successfully!",
      walletMoneyDiscountCoupons: rechargeWallet,
    });
  } catch (error) {
    console.log(
      "Error at getWalletDiscountCoupon in coupon/coupon => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch coupons",
      data: null,
    });
  }
};

module.exports.applyRechargeWalletCoupon = async (request, response, next) => {
  try {
    const { couponId, amount } = request.body;

    const coupon = await RechargeWalletCouponModel.findById(couponId);

    if (!coupon) {
      return response.status(400).json({
        success: false,
        message: "Failed to get recharge Wallet coupon",
        data: null,
      });
    }

    if (coupon.amount !== parseInt(amount)) {
      return response.status(400).json({
        success: false,
        message: `This coupons is only valid for ${coupon.amount} only.`,
        data: null,
      });
    }

    const totalAmount = parseInt(amount) + coupon.getExtraMoney;

    return response.status(200).json({
      success: true,
      message: "recharge Wallet coupon applied successfully!",
      data: { totalAmount },
    });
  } catch (error) {
    console.log(
      "Error at rechargeWalletCoupon in applyRechargeWalletCoupon/coupon => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to applyRechargeWalletCoupon",
      data: null,
    });
  }
};
