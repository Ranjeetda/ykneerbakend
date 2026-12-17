const DeliveryBoyModel = require("../../models/deliveryBoy");
const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const { generateJWTToken } = require("../../utils/jwtToken");
const { generateHashPassword } = require("../../utils/hashPassword");
const bcrypt = require("bcrypt");
const {
  sendOtp,
  generateCode,
  verifyOtp,
} = require("../../services/otp-service/otp");
const OtpModel = require("../../models/otp");

const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");
const NotificationMessage = require("../../services/push-notification/notification-message");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const { capitalize } = require("../../utils/formatter");
const { generatePassword } = require("../../utils/password-generator");
const {sendSms} = require('../../services/otp-service/sms')

/**
 * @disc   Registers user with phone and password and sends OTP for verification
 * @access public, role["EMPLOYEE"]
 * @url    POST  api/v1/auth/employee/register
 */
module.exports.employeeRegister = async (request, response, next) => {
  try {
    const {
      name,
      phone,
      address,
      employerId,
      locationId,
      employeeFirebaseToken,
      countryCode,
    } = request.body;

    const password = generatePassword()

    // hashing password
    const hashPassword = await generateHashPassword(password);

    // checking if the phone number already exists in the collection
    const userExists = await DeliveryBoyModel.findOne({
      $and: [{ phone: phone }, { isDeleted: false }],
    });

    if (userExists) {
      return response.status(409).json({
        success: false,
        message:
          "This Employee already exists! Please use another phone number!",
        data: null,
      });
    }

    let firebaseTokenArr = [];
    firebaseTokenArr.push(employeeFirebaseToken);

    // creating delivery boy in deliveryboys collection
    const userRegistered = await DeliveryBoyModel.create({
      name:capitalize(name),
      phone,
      password: hashPassword,
      address,
      employerId,
      locationId,
      countryCode,
      firebaseToken: firebaseTokenArr,
    });

    // checking if the user is not created
    if (!userRegistered) {
      return response.status(500).json({
        success: false,
        message: "Failed to create a new delivery boy!",
        data: null,
      });
    }

    userRegistered.password = null;
    delete userRegistered["password"];

    const tokenData = {
      _id: userRegistered._id,
      role: userRegistered.role,
    };

    // creating jwt token
    const token = await generateJWTToken(tokenData);
    // returns a success response by default if everything goes well

    //send notification to supplier
    const supplierEmployeeAddedNotification = new NotificationMessage(
      "Congratulations!",
      "Employee added successfully"
    );
    const location = await LocationModel.findOne({
      _id: locationId,
    }).select("firebaseToken");

     // send login credentials to deliveryBoy
    const message = `Your login password for YkNeer is ${password}`  
    await sendSms(message,phone)

    //add notitfication for user
    await NotificationModel.create({
      title: supplierEmployeeAddedNotification.title,
      body: supplierEmployeeAddedNotification.body,
      notificationType: notificationType.LOCATION,
      identifier: location._id,
    });

    const { firebaseToken } = location;
    await sendNotificationToMultiple(
      firebaseToken,
      supplierEmployeeAddedNotification
    );
    
    return response.status(201).json({
      success: true,
      message: "User registered successfully!",
      data: { token: "Bearer " + token, userData: userRegistered },
    });
  } catch (error) {
    console.log(
      "Server Error at register in authentication/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to register deliveryBoy!",
      data: error,
    });
  }
};

/**
 * Logins delivery boy with phone and password and sends OTP if not verified
 * @access public, role["EMPLOYEE"]
 * @url    POST  api/v1/auth/employee/login
 */
module.exports.employeeLogin = async (request, response, next) => {
  try {
    const { phone, password, employeeFirebaseToken } = request.body;

    let firebaseTokenArr = [];
    firebaseTokenArr.push(employeeFirebaseToken);

    // checking if the user exists in the collection
    const userData = await DeliveryBoyModel.findOneAndUpdate(
      { phone: phone },
      { $set: { firebaseToken: firebaseTokenArr } },
      { new: true }
    )
      .lean()
      .select("+password")
      .populate("locationId", "locationCode qrCodeLink name");

    if (!userData) {
      return response.status(404).json({
        success: false,
        message: "User does not exists! Please check your phone number!",
        data: null,
      });
    }

    // comparing passwords
    const correctPassword = await bcrypt.compare(password, userData.password);
    if (!correctPassword) {
      return response.status(401).json({
        success: false,
        message: "Password does not match! Please try again",
        data: null,
      });
    }

    // deleting the password field before creating the jwt token
    delete userData.password;

    const tokenData = {
      _id: userData._id,
      role: userData.role,
    };

    // creating a jwt token
    const token = await generateJWTToken(tokenData);

    // returns a success response by default if everything goes well
    return response.status(200).json({
      success: true,
      message: "Login Successful!",
      data: { token: "Bearer " + token, userData: userData },
    });
  } catch (error) {
    console.log(
      "Server Error at login in authentication/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to login delivery boy!",
      data: error,
    });
  }
};

exports.employeeForgotPassword = async (request, response) => {
  try {
    const { phone } = request.body;

    const user = await DeliveryBoyModel.findOne({ phone: phone });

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

exports.verifyEmployeeOtp = async (request, response) => {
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
    DeliveryBoyModel.findOneAndUpdate(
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
 *  This controller lets the employee update his password
 * @access      public  role['USER']
 * @url         PUT   /ap1/v1/auth/employee/:employeeId/update-password
 */
module.exports.updateEmployeePassword = async (request, response, next) => {
  try {
    const { employeeId } = request.params;
    const { oldPassword, newPassword, confirmNewPassword } = request.body;

    // checking if the new password and confirm New Password are not the same
    if (newPassword !== confirmNewPassword) {
      return response.status(401).json({
        success: false,
        message: "Your new password and confirm password does not match!",
        data: null,
      });
    }

    const employeeFound = await DeliveryBoyModel.findOne({
      _id: employeeId,
    }).select("+password");

    if (!employeeFound) {
      return response.status(404).json({
        success: false,
        message: "No user found for this Id!",
        data: null,
      });
    }

    const correctPassword = await bcrypt.compare(
      oldPassword,
      employeeFound.password
    );

    if (!correctPassword) {
      return response.status(401).json({
        success: false,
        message: "Your old password does not match!",
        data: null,
      });
    }

    const hashedPassword = await generateHashPassword(newPassword);
    const updatedEmployee = await DeliveryBoyModel.findOneAndUpdate(
      { _id: employeeId },
      { $set: { password: hashedPassword } },
      { new: true }
    );

    if (!updatedEmployee) {
      return response.status(500).json({
        success: false,
        message: "Failed to update password!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Password updated successfully!",
      data: updatedEmployee,
    });
  } catch (error) {
    console.log(
      "Error at updateEmployeePassword in authentication/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update employee password!",
      data: error,
    });
  }
};

/**
 *  This controller lets the employee logout
 * @access      public  role['EMPLOYEE']
 * @url         PUT   /ap1/v1/auth/employee/:employeeId/logout
 */
module.exports.employeeLogout = async (request, response, next) => {
  try {
    const { employeeId } = request.params;
    const loggedOut = await DeliveryBoyModel.findOneAndUpdate(
      {
        _id: employeeId,
      },
      { $set: { firebaseToken: [] } }
    );

    if (!loggedOut) {
      return response.status(500).json({
        success: false,
        message: "Failed to logout Employee!",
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
      "Error at employeeLogout in authentication/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to logout employee!",
      data: error,
    });
  }
};
