const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");
const LocationModel = require("../../models/location");
const SupplierModel = require("../../models/supplier");
const FastDeliveryChargeModel = require("../../models/fast-delivery-charge");
const FloorChargeModel = require("../../models/floor-charge");
const { generateJWTToken } = require("../../utils/jwtToken");
const { generateHashPassword } = require("../../utils/hashPassword");
const { generateLocationCode } = require("../../utils/locationCode");

const {
  sendOtp,
  generateCode,
  verifyOtp,
} = require("../../services/otp-service/otp");
const OtpModel = require("../../models/otp");

const { uploadFileToS3 } = require("../../services/s3-service/upload");
const { generateQRCode } = require("../../utils/qrGenerator");
const { capitalize } = require("../../utils/formatter");
const { request, response } = require("express");

/**
 *  Registers supplier with phone and password and sends OTP for verification
 *  @access   public, role["LOCATION"]
 *  @url      POST  api/v1/auth/location/register
 */
module.exports.locationRegister = async (request, response, next) => {
  try {
    // Fetching supplier details and location details from request body
    const {
      ownerName,
      ownerPhoneNumber,
      ownerOfficeAddress,
      // ownerAadharNumber,
      ownerEmail,
      // ownerPanNumber,
      // ownerPanName,
      // ownerPanAddress,
      // ownerGSTRegistered,
      // ownerGSTNumber,
      countryCode,
    } = request.body;

    const {
      storeName,
      storeEmail,
      storePhoneNumber,
      storeOfficeAddress,
      // securityDepositAmount,
      // storeBankAccountNumber,
      // storeBankAccountType,
      // storeBankIFSCCode,
      // storeUPI,
      latitude,
      longitude,
      deliveredRadius,
      password,
      confirmPassword,
      locationFirebaseToken,
      // fastDeliveryCharges,
    } = request.body;

    // Checking if the password and confirm password are not the same
    if (password !== confirmPassword) {
      return response.status(401).json({
        success: false,
        message: "Your password and confirm password do not match!",
        data: null,
      });
    }

    // Checking if the phone number already exists in the collection
    const locationExists = await LocationModel.findOne({
      phone: storePhoneNumber,
    });

    if (locationExists) {
      return response.status(409).json({
        success: false,
        message: "Store Phone Number already exists! Please login to continue!",
        data: null,
      });
    }

    let storeLocationCode;
    await generateLocationCode().then((storeCode) => {
      storeLocationCode = storeCode;
    });

    // Hashing password
    const hashPassword = await generateHashPassword(password);

    // Creating supplier in suppliers collection
    const supplierRegistered = await SupplierModel.create({
      name: capitalize(ownerName),
      email: ownerEmail,
      phone: ownerPhoneNumber,
      officeAddress: ownerOfficeAddress,
      // aadhar: ownerAadharNumber,
      // panNumber: ownerPanNumber,
      // panName: ownerPanName,
      // panAddress: ownerPanAddress,
      // isGSTRegistered: ownerGSTRegistered,
      // gstinNumber: ownerGSTNumber,
      countryCode: countryCode,
    });

    // Checking if the supplier is not created
    if (!supplierRegistered) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new supplier!",
        data: null,
      });
    }

    const qrCodeBase64 = await generateQRCode(storeLocationCode);
    const imageBuffer = Buffer.from(
      qrCodeBase64.replace(/^data:image\/\w+;base64,/, ""),
      "base64"
    );

    const params = {
      Key: `qrcodes/${uuidv4()}.png`,
      Body: imageBuffer,
      ContentType: "image/png",
    };

    const qrCodeURL = await uploadFileToS3(params);

    let firebaseTokenArr = [];
    firebaseTokenArr.push(locationFirebaseToken);

    // Creating location in locations collection
    const locationRegistered = await LocationModel.create({
      name: storeName,
      email: storeEmail,
      phone: storePhoneNumber,
      address: storeOfficeAddress,
      supplierId: supplierRegistered._id,
      // securityDepositAmount: securityDepositAmount,
      // bankAccountNumber: storeBankAccountNumber,
      // bankAccountType: storeBankAccountType,
      // bankIFSCCode: storeBankIFSCCode,
      // UPIId: storeUPI,
      locationCode: storeLocationCode,
      latitude,
      longitude,
      // In metres. A radius of 0 would never match a customer, so default to 5 km
      deliveredRadius: Number(deliveredRadius) > 0 ? Number(deliveredRadius) : 5000,
      countryCode,
      password: hashPassword,
      qrCodeLink: qrCodeURL,
      // aadhar: ownerAadharNumber,
      // panNumber: ownerPanNumber,
      // panName: ownerPanName,
      // panAddress: ownerPanAddress,
      // isGSTRegistered: ownerGSTRegistered,
      // fastDeliveryCharges: fastDeliveryCharges,
      // gstinNumber: ownerGSTNumber,
      firebaseToken: firebaseTokenArr,
      slots: [], // Store an empty array for slots
    });

    // Checking if the location is not created
    if (!locationRegistered) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new Store!",
        data: null,
      });
    }

    // Deleting the password field before creating the JWT token
    delete locationRegistered.password;

    const tokenData = {
      _id: locationRegistered._id,
      role: locationRegistered.role,
    };

    // Creating JWT token
    const token = await generateJWTToken(tokenData);

    // Create fast delivery charge data for the location with 0 charges
    const fastDeliveryChargeData = await FastDeliveryChargeModel.create({
      charges: [{ numOfCans: 1, fastDeliveryCharge: 5 }],
      locationId: locationRegistered._id,
    });

    if (!fastDeliveryChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to create fast delivery charge data",
        data: null,
      });
    }

    // Create floor charge data for the location with startFloor as 0 and charges as 0
    const floorChargeData = await FloorChargeModel.create({
      startFloor: 3,
      floorCharge: 3,
      locationId: locationRegistered._id,
    });

    if (!floorChargeData) {
      return response.status(500).json({
        success: false,
        message: "Failed to create floor charge data",
        data: null,
      });
    }

    // Returns a success response by default if everything goes well
    return response.status(200).json({
      success: true,
      message: "Store registered successfully!",
      data: { token: "Bearer " + token, locationData: locationRegistered },
    });
  } catch (error) {
    console.log(
      "Server Error at register in authentication/location => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to register Store!",
      data: error,
    });
  }
};

// @disc   Logins location with phone and password and sends OTP if not verified
// @access public, role["LOCATION"]
// @url    POST  api/v1/auth/location/login
module.exports.locationLogin = async (request, response, next) => {
  try {
    const { phone, password, locationFirebaseToken } = request.body;

    // checking if the user exists in the collection
    const locationData = await LocationModel.findOneAndUpdate(
      { phone: phone },
      { $push: { firebaseToken: locationFirebaseToken } },
      { new: true }
    )
      .lean()
      .select([
        "+password",
        "-bankAccountNumber",
        "-bankAccountType",
        "-bankIFSCCode",
        "-UPIId",
      ]);

    if (!locationData) {
      return response.status(404).json({
        success: false,
        message: "User does not exists! Please register to continue!",
        data: null,
      });
    }

    // comparing passwords
    const correctPassword = await bcrypt.compare(
      password,
      locationData.password
    );
    if (!correctPassword) {
      return response.status(401).json({
        success: false,
        message: "Password does not match! Please try again",
        data: null,
      });
    }

    // deleting the password field before creating the jwt token
    delete locationData.password;

    const tokenData = {
      _id: locationData._id,
      role: locationData.role,
    };

    // creating jwt token
    const token = await generateJWTToken(tokenData);

    // returns a success response by default if everything goes well
    return response.status(200).json({
      success: true,
      message: "Login Successful",
      // data: { token: "Bearer " + token, locationData: locationData }, // remove fetch full data at the time of supplier login
      data: { token: "Bearer " + token, locationId: locationData._id }, // return only _id of the location <- Subhajit (30/06/2023)
    });
  } catch (error) {
    console.log(
      "Server Error at login in authentication/location => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to login store!",
      data: error,
    });
  }
};

exports.locationForgotPassword = async (request, response) => {
  try {
    const { phone } = request.body;

    const user = await LocationModel.findOne({ phone: phone });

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

    let otp = await OtpModel.create({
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

exports.verifyLocationOtp = async (request, response) => {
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
    LocationModel.findOneAndUpdate(
      {
        phone: phone,
      },
      {
        isVerified: true,
      }
    ),
  ]);
  return response.status(200).json({
    success: true,
    message: " Otp Verified",
    data: null,
  });
};

module.exports.updateLocationPassword = async (request, response, next) => {
  try {
    const { password, phone } = request.body;

    const hashedPassword = await generateHashPassword(password);

    const updatedLocation = await LocationModel.findOneAndUpdate(
      { phone: phone },
      { $set: { password: hashedPassword } },
      { new: true }
    );

    if (!updatedLocation) {
      return response.status(401).json({
        success: false,
        message: "No user registered on this number ",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Password updated successfully!",
      data: updatedLocation,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update password!",
      data: error,
    });
  }
};

module.exports.sendUpdatePhoneOTP = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { phone } = request.body;

    const locationFound = await LocationModel.findOne({ _id: locationId });

    if (!locationFound) {
      return response.status(404).json({
        success: false,
        message: "No user registered on this number ",
        data: null,
      });
    }
    // generate randome 4-digit code
    const code = generateCode();
    const hashCode = await generateHashPassword(code);

    let otp = await OtpModel.create({
      identifier: phone,
      code: hashCode,
    });
    try {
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
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: "Server error! Failed to send otp!",
      data: error,
    });
  }
};

module.exports.verifyUpdatePhoneOTP = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { phone, code } = request.body;

    const locationFound = await LocationModel.findOne({ _id: locationId });

    if (!locationFound) {
      return response.status(404).json({
        success: false,
        message: "No user registered on this number ",
        data: null,
      });
    }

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
      LocationModel.findOneAndUpdate(
        {
          _id: locationId,
        },
        {
          phone: phone,
          isVerified: true,
        }
      ),
    ]);
    return response.status(200).json({
      success: true,
      message: " Otp Verified",
      data: null,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: "Server error! Failed to verify otp!",
      data: error,
    });
  }
};

/**
 *  This controller lets the location logout
 * @access      public  role['LOCATION']
 * @url         PUT   /ap1/v1/auth/location/:locationId/logout
 */
module.exports.locationLogout = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { firebaseToken } = request.query;

    const loggedOut = await LocationModel.findOneAndUpdate(
      {
        _id: locationId,
      },
      { $pull: { firebaseToken: firebaseToken } } // Remove the specified firebaseToken from the array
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
      message: "User LoggedOut Successfully!",
      data: null,
    });
  } catch (error) {
    console.log(
      "Error at locationLogout in authentication/location => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to logout user!",
      data: error,
    });
  }
};

exports.sendVerifyPhoneOtp = async (request, response) => {
  try {
    const { phone } = request.body;

    // generate randome 4-digit code
    const code = generateCode();
    const hashCode = await generateHashPassword(code);

    try {
      let otp = await OtpModel.create({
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
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: "Server error! Failed to send otp!",
      data: error,
    });
  }
};

/**
 *  Fetches location data based on locationId
 *  @access   public, role["LOCATION"]
 *  @url      GET  api/v1/auth/locations/:locationId/fetch-location-details
 */
module.exports.fetchLocationData = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    // Fetch the location data based on locationId
    const locationData = await LocationModel.findById(locationId).lean();

    if (!locationData) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Location data fetched successfully",
      data: locationData,
    });
  } catch (error) {
    console.log("Error fetching location data: ", error);
    return response.status(500).json({
      success: false,
      message: "Failed to fetch location data",
      data: null,
    });
  }
};


module.exports.deleteSlotsBySlotId = async(request, response, next) => {
  
}

/**
 * Logout all users by incrementing sessionVersion for all records.
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} JSON response with success or failure
 */
exports.logoutAllUsers = async (req, res) => {
  try {
    // Increment sessionVersion for all locations in the database
    const result = await LocationModel.updateMany({}, { $inc: { sessionVersion: 1 } });

    return res.status(200).json({
      success: true,
      message: "All users have been logged out successfully.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Error during logout-all operation:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while logging out all users.",
      error: error.message,
    });
  }
};
