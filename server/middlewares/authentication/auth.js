const jwt = require("jsonwebtoken");
const UserModel = require("../../models/user");
const DeliveryBoyModel = require("../../models/deliveryBoy");
const LocationModel = require("../../models/location");

const config = require("../../configs/config");

/**
 * Auth middleware for user, using request headers
 * @access private role["USER"]
 * @url    none
 */
module.exports.isAuthorizedUser = async (request, response, next) => {
  try {
    const authHeader = request.header("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new Error("Invalid Authorization header");
    }
    const token = authHeader.replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);
    const userFound = await UserModel.findOne({
      _id: decoded._id,
    }).select("-password");

    if (!userFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }
    request.user = userFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedUser in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize user!",
      data: error,
    });
  }
};

/**
 * Auth middleware for location, using request headers
 * @access private role["LOCATION"]
 * @url    none
 */
module.exports.isAuthorizedLocation = async (request, response, next) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);
    const locationFound = await LocationModel.findOne({
      _id: decoded.locationId,
    }).select(
      "-password",
      "-bankAccountNumber",
      "-bankAccountType",
      "-bankIFSCCode",
      "-UPIId"
    );

    if (!locationFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }
    request.location = userFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedLocation in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize location!",
      data: error,
    });
  }
};

/**
 * Auth middleware for employee, using request headers
 * @access private role["EMPLOYEE"]
 * @url    none
 */
module.exports.isAuthorizedEmployee = async (request, response, next) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);
    const employeeFound = await DeliveryBoyModel.findOne({
      _id: decoded.employeeId,
    }).select("-password");

    if (!employeeFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }
    request.employee = employeeFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedEmployee in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize employee!",
      data: error,
    });
  }
};

/**
 * Auth middleware for user & location, using request headers
 * @access private role["USER LOCATION"]
 * @url    none
 */
module.exports.isAuthorizedUserLocation = async (request, response, next) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);

    const locationFound = await LocationModel.findOne({
      _id: decoded.locationId,
    }).select(
      "-password",
      "-bankAccountNumber",
      "-bankAccountType",
      "-bankIFSCCode",
      "-UPIId"
    );

    if (!locationFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    const userFound = await UserModel.findOne({
      _id: decoded.userId,
    }).select("-password");

    if (!userFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    request.location = locationFound;
    request.user = userFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedUserLocation in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize location or user!",
      data: error,
    });
  }
};

/**
 * Auth middleware for user & employee, using request headers
 * @access private role["USER EMPLOYEE"]
 * @url    none
 */
module.exports.isAuthorizedUserEmployee = async (request, response, next) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);

    const employeeFound = await DeliveryBoyModel.findOne({
      _id: decoded.employeeId,
    }).select("-password");

    if (!employeeFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    const userFound = await UserModel.findOne({
      _id: decoded.userId,
    }).select("-password");

    if (!userFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    request.location = employeeFound;
    request.user = userFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedUserEmployee in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize employee or user!",
      data: error,
    });
  }
};

/**
 * Auth middleware for employee & location, using request headers
 * @access private role["LOCATION EMPLOYEE"]
 * @url    none
 */
module.exports.isAuthorizedLocationEmployee = async (
  request,
  response,
  next
) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);

    const employeeFound = await DeliveryBoyModel.findOne({
      _id: decoded.employeeId,
    }).select("-password");

    if (!employeeFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    const locationFound = await LocationModel.findOne({
      _id: decoded.locationId,
    }).select(
      "-password",
      "-bankAccountNumber",
      "-bankAccountType",
      "-bankIFSCCode",
      "-UPIId"
    );

    if (!locationFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    request.location = employeeFound;
    request.employee = employeeFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedLocationEmployee in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize employee or location!",
      data: error,
    });
  }
};

/**
 * Auth middleware for employee, location, user using request headers
 * @access private role["LOCATION EMPLOYEE USER"]
 * @url    none
 */
module.exports.isAuthorizedLocationEmployeeUser = async (
  request,
  response,
  next
) => {
  try {
    const token = request.header("Authorization").replace("Bearer ", "");
    const decoded = jwt.verify(token, config.JWT_AUTH_TOKEN);

    const employeeFound = await DeliveryBoyModel.findOne({
      _id: decoded.employeeId,
    }).select("-password");

    if (!employeeFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    const locationFound = await LocationModel.findOne({
      _id: decoded.locationId,
    }).select(
      "-password",
      "-bankAccountNumber",
      "-bankAccountType",
      "-bankIFSCCode",
      "-UPIId"
    );

    if (!locationFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    const userFound = await UserModel.findOne({
      _id: decoded.userId,
    }).select("-password");

    if (!userFound) {
      return response.status(401).json({
        success: false,
        message: "You are not authorized to use this data!",
        data: null,
      });
    }

    request.location = locationFound;
    request.employee = employeeFound;
    request.user = userFound;
    next();
  } catch (error) {
    console.log(
      "Error at isAuthorizedLocationEmployeeUser in middleware/authentication => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to authorize employee, location or user!",
      data: error,
    });
  }
};
