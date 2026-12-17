const bcrypt = require("bcrypt");

const UserModel = require("../../models/user");
const OtpModel = require("../../models/otp");
const CartModel = require("../../models/cart");
const LocationModel = require("../../models/location");
const { sendSms } = require("../../services/otp-service/sms");
const { generateJWTToken } = require("../../utils/jwtToken");
const { generateHashPassword } = require("../../utils/hashPassword");
const { generateLocationCode } = require("../../utils/locationCode");
const { capitalize } = require("../../utils/formatter");
const { generatePassword } = require("../../utils/password-generator");

const {
  sendOtp,
  generateCode,
  verifyOtp,
} = require("../../services/otp-service/otp");
const ReferralModel = require("../../models/referral");
const {
  referralBonus,
  FIRST_ORDER_DISCOUNT,
  USER_ONBOARD_SMS,
} = require("../../configs/config");
const { addPopUp } = require("../../services/pop-up/pop-up");

//asdf2
module.exports.isReferralCodeExist = async (request, response, next) => {
  try {
    const { referralCode } = request.body;

    referral = await ReferralModel.findOne({
      referralCode: referralCode,
    });

    if (!referral) {
      return response.status(400).json({
        success: false,
        message: "No referral code found",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "referral code found",
      data: referral,
    });
  } catch (error) {
    console.log(
      "Server Error at isReferralCodeExist in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get referral code",
      data: error,
    });
  }
};
//asdf2

/**
 *  Registers user with phone and password and sends OTP for verification
 *  @access public, role["USER"]
 *  @url    POST  api/v1/auth/user/register
 * */
module.exports.userRegister = async (request, response, next) => {
  try {
    const {
      name,
      phone,
      // password,
      // confirmPassword,
      userFirebaseToken,
      countryCode,
      referralCode,
      locationCode,
      accepted = false,
    } = request.body;

    // checking if the password and confirm password are not the same
    // if (password !== confirmPassword) {
    //   return response.status(401).json({
    //     success: false,
    //     message: "Your password and confirm password does not match!",
    //     data: null,
    //   });
    // }
    // let pass = password;
    let pass;
    let referral;

    if (referralCode) {
      referral = await ReferralModel.findOne({
        referralCode: referralCode,
        // referrals: { asdf
        //   $gt: 0,
        // },
      });

      if (!referral) {
        //asdf2
        return response.status(400).json({
          success: false,
          message: "No referral code found code",
          data: null,
        });
      } //

      if (!Object.keys(referral).length) {
        return response.status(401).json({
          success: false,
          message: "Invalid referral code !",
          data: null,
        });
      }
    }

    let foundedLocation;
    if (locationCode) {
      foundedLocation = await LocationModel.findOne({
        locationCode: locationCode,
      }).populate("supplierId");

      if (!foundedLocation)
        return response.status(400).json({
          success: false,
          message: "No location with this code",
          data: null,
        });
    }

    // checking if the phone number already exists in the collection
    const userExists = await UserModel.findOne({
      phone: phone,
    });

    if (userExists) {
      //if userexists in manual user registeration
      if (!locationCode)
        return response.status(409).json({
          success: false,
          message: "User already exists! Please login to continue!",
          data: null,
        });
      //check if user is logged into another supplier and wallet balance is zero
      if (userExists.currentLocation && !accepted && locationCode) {
        // if user is logged into same supplier
        if (
          userExists.currentLocation.toString() ===
          foundedLocation._id.toString()
        ) {
          return response.status(409).json({
            success: false,
            message: "User is already subscribed to this location",
            data: null,
          });
        }
        // check if user is eligible to change location
        if (userExists.wallet || userExists.emptyCans) {
          return response.status(400).json({
            success: false,
            message: "Cannot add user with pending balance or cans",
            data: null,
          });
        }
        await addPopUp(
          `Supplier Invitation`,
          `${foundedLocation.supplierId.name} has requested to add you`,
          "USER",
          userExists._id,
          "USER-INVITATION",
          null,
          locationCode
        );
        return response.status(200).json({
          success: true,
          message: "Invitation sent successfully",
          data: null,
        });
      }
    }

    //adding Cart to user Schema

    const createdCart = await CartModel.create({
      products: [],
      isFirstOrder: true, // code added by Subhajit
      discountPercentage: 0,
    });

    if (!createdCart) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new cart!",
        data: null,
      });
    }

    let firebaseTokenArr = [];
    if (userFirebaseToken) {
      firebaseTokenArr.push(userFirebaseToken);
    }

    // adding user to location if supplier is adding customer

    let isPhoneVerified = false;

    if (locationCode) {
      isPhoneVerified = true;

      let pass = generatePassword();

      const message = USER_ONBOARD_SMS.replace(
        "{#SUPPLIER_NAME#}",
        foundedLocation.supplierId.name
      )
        .replace("{#SUPPLIER_NAME#}", foundedLocation.supplierId.name)
        .replace("{#LOCATION_CODE#}", foundedLocation.locationCode)
        .replace("{#LOCATION_NAME#}", foundedLocation.name)
        .replace("{#USER_NAME#}", name)
        .replace("{#PHONE#}", phone)
        .replace("{#PASSWORD#}", pass);

      console.log(message);

      await sendSms(message, phone);
    }

    //const hashedPassword = await generateHashPassword(pass);

    let referredBy;

    if (!referralCode) {
      referredBy = {};
    } else {
      referredBy = {
        userId: referral.userId,
        referralCode: referralCode,
      };
    }

    // creating user in users collection
    let userRegistered;
    if (userExists) {
      userRegistered = await UserModel.findOneAndUpdate(
        {
          _id: userExists._id,
        },
        {
          name: capitalize(name),
          phone,
          countryCode,
          //  password: hashedPassword,
          cart: createdCart._id,
          firebaseToken: firebaseTokenArr,
          currentLocation: foundedLocation ? foundedLocation._id : null,
          isPhoneVerified: isPhoneVerified,
        }
      );
    } else {
      userRegistered = await UserModel.create({
        name: capitalize(name),
        phone,
        countryCode,
        //password: hashedPassword,
        cart: createdCart._id,
        firebaseToken: firebaseTokenArr,
        currentLocation: foundedLocation ? foundedLocation._id : null,
        isPhoneVerified: isPhoneVerified,
        wallet: 0,
        coin: 100,
        referredBy,
      });
    }

    //redeem referral
    // if (referralCode) {
    //   await UserModel.findOneAndUpdate(
    //     {
    //       _id: userRegistered._id,
    //     },
    //     {
    //       $inc: {
    //         coin: referralBonus, //asdf
    //       },
    //     }
    //   );

    //   await UserModel.findOneAndUpdate(
    //     {
    //       _id: referral.userId,
    //     },
    //     {
    //       $inc: {
    //         coin: referralBonus, //asdf
    //       },
    //     }
    //   );
    //   await ReferralModel.findOneAndUpdate(
    //     {
    //       referralCode: referralCode,
    //     },
    //     {
    //       $inc: {
    //         referrals: 1, //asdf
    //       },
    //     }
    //   );
    // }

    let redeemCode;

    await generateLocationCode().then((code) => {
      redeemCode = code;
    });

    //create user referral code
    await ReferralModel.create({
      userId: userRegistered._id,
      referralCode: redeemCode,
    });
    // checking if the user is not created
    if (!userRegistered) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new user!",
        data: null,
      });
    }

    const tokenData = {
      _id: userRegistered._id,
      role: userRegistered.role,
    };

    userRegistered.password = null;
    delete userRegistered["password"];
    // creating jwt token
    const token = await generateJWTToken(tokenData);

    // returns a success response by default if everything goes well
    return response.status(201).json({
      success: true,
      message: "User registered successfully!",
      data: { token: "Bearer " + token, userData: userRegistered },
    });
  } catch (error) {
    console.log(
      "Server Error at register in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to register user!",
      data: error,
    });
  }
};

/**
 * Logins user with phone and password and sends OTP if not verified
 * @access    public, role["USER"]
 * @url       POST  api/v1/auth/user/login
 */
module.exports.userLogin = async (request, response, next) => {
  try {
    // old code
    // const { phone, password, userFirebaseToken } = request.body;

    // password removed
    const { phone, userFirebaseToken } = request.body;

    let firebaseTokenArr = [];
    firebaseTokenArr.push(userFirebaseToken);
    const userData = await UserModel.findOneAndUpdate(
      { phone: phone },
      { $set: { firebaseToken: firebaseTokenArr } },
      { new: true }
    )
      .lean()
      .populate(
        "currentLocation",
        "name qrCodeLink locationCode supplierId slots"
      );
    // checking if the user exists in the collection
    if (!userData) {
      return response.status(404).json({
        success: false,
        message: "User does not exists! Please register to continue!",
        data: null,
      });
    }

    //// comparing passwords
    // const correctPassword = await bcrypt.compare(password, userData.password);
    // if (!correctPassword) {
    //   return response.status(401).json({
    //     success: false,
    //     message: "Password does not match! Please try again",
    //     data: null,
    //   });
    // }

    //delete userData.password;
    // // console.log(userData)

    const tokenData = {
      _id: userData._id,
      role: userData.role,
    };

    // get the token
    const token = await generateJWTToken(tokenData);

    // returns a success response by default if everything goes well
    return response.status(200).json({
      success: true,
      //  message: "Login Successful",
      message: "User exist",
      data: { token: "Bearer " + token, userData },
    });
  } catch (error) {
    console.log(
      "Server Error at login in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to login user!",
      data: error,
    });
  }
};

exports.userForgotPassword = async (request, response) => {
  try {
    const { phone } = request.body;

    const user = await UserModel.findOne({ phone: phone });

    if (!user) {
      return response.status(404).json({
        success: false,
        message: "No user registered on this number ",
        data: null,
      });
    }
    // generate randome 4-digit code
    const code = generateCode();
    const hashCode = await generateHashPassword(code);

    const otp = await OtpModel.create({
      identifier: phone,
      code: hashCode,
    });

    const otpSent = await sendOtp(phone, code);

    if (!otpSent) {
      return response.status(500).json({
        success: false,
        message: "Failed to send otp ",
        data: null,
      });
    }
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Server error ${err}`,
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "Successfully sent otp ",
    data: null,
  });
};

exports.verifyUserOtp = async (request, response) => {
  // console.log(request.body);
  const { phone, code } = request.body;

  try {
    const valid = await verifyOtp(phone, code);

    if (!valid)
      return response.status(401).json({
        success: false,
        message: "Invalid Otp",
        data: null,
      });
  } catch (err) {
    return response.status(200).json({
      success: false,
      message: `Internal Server error ${err}`,
      data: null,
    });
  }
  await Promise.all([
    OtpModel.deleteMany({
      identifier: phone,
    }),
    UserModel.findOneAndUpdate(
      {
        phone: phone,
      },
      {
        isPhoneVerified: true,
      }
    ),
  ]);
  return response.status(200).json({
    success: true,
    message: " Otp Verified",
    data: null,
  });
};

/**
 *  This controller lets the user update his password
 * @access      public  role['USER']
 * @url         PUT   /ap1/v1/auth/user/:userId/update-password
 */
module.exports.updateUserPassword = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const { oldPassword, newPassword, confirmNewPassword } = request.body;

    // checking if the new password and confirm New Password are not the same
    if (newPassword !== confirmNewPassword) {
      return response.status(401).json({
        success: false,
        message: "Your new password and confirm password does not match!",
        data: null,
      });
    }

    const userFound = await UserModel.findOne({ _id: userId }).select(
      "+password"
    );

    if (!userFound) {
      return response.status(404).json({
        success: false,
        message: "No user found for this Id!",
        data: null,
      });
    }

    const correctPassword = await bcrypt.compare(
      oldPassword,
      userFound.password
    );

    if (!correctPassword) {
      return response.status(401).json({
        success: false,
        message: "Your old password does not match!",
        data: null,
      });
    }

    const hashedPassword = await generateHashPassword(newPassword);
    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: userId },
      { $set: { password: hashedPassword } },
      { new: true }
    );

    if (!updatedUser) {
      return response.status(500).json({
        success: false,
        message: "Failed to update password!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Password updated successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log(
      "Error at updateUserPassword in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update user password!",
      data: error,
    });
  }
};

/**
 *  This controller lets the user logout
 * @access      public  role['USER']
 * @url         PUT   /ap1/v1/auth/user/:userId/logout
 */
module.exports.userLogout = async (request, response, next) => {
  try {
    const { userId } = request.params;
    const loggedOut = await UserModel.findOneAndUpdate(
      {
        _id: userId,
      },
      { $set: { firebaseToken: [] } }
    );

    if (!loggedOut) {
      return response.status(500).json({
        success: false,
        message: "Failed to logout User!",
        data: null,
      });
    }
    return response.status(200).json({
      success: true,
      message: "User LoggedOut SuccessFully!",
      data: null,
    });
  } catch (error) {
    console.log(
      "Error at userLogout in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to logout user!",
      data: error,
    });
  }
};

module.exports.userEnter = async (request, response, next) => {
  try {
    const { phone, userFirebaseToken } = request.body;

    let firebaseTokenArr = [];
    firebaseTokenArr.push(userFirebaseToken);
    const userData = await UserModel.findOneAndUpdate(
      { phone: phone },
      { $set: { firebaseToken: firebaseTokenArr } },
      { new: true }
    )
      .lean()
      .select("+password")
      .populate(
        "currentLocation",
        "name qrCodeLink locationCode supplierId slots"
      );
    // checking if the user exists in the collection
    if (!userData) {
      return response.status(404).json({
        success: false,
        message: "User does not exists! Please register to continue!",
        data: null,
      });
    }

    const tokenData = {
      _id: userData._id,
      role: userData.role,
    };

    // get the token
    const token = await generateJWTToken(tokenData);

    // returns a success response by default if everything goes well
    return response.status(200).json({
      success: true,
      message: "user exist",
      data: { token: "Bearer " + token, userData },
    });
  } catch (error) {
    console.log(
      "Server Error at login in authentication/user => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to login user!",
      data: error,
    });
  }
};
