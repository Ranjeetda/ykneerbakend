/**
 * Role auth for admin
 * @access private role["ADMIN"]
 * @url    none
 */
module.exports.authorizeAdmin = (...roles) => {
  return (request, response, next) => {
    if (!roles.includes("admin")) {
      return response.status(401).json({
        success: false,
        message: `User role ${request.employee.role} is not authorized to access this route`,
        data: null,
      });
    }
    next();
  };
};

/**
 * Role auth for user
 * @access private role["USER"]
 * @url    none
 */
module.exports.authorizeUser = (...roles) => {
  return (request, response, next) => {
    if (!roles.includes(request.user.role)) {
      return response.status(401).json({
        success: false,
        message: `User role ${request.user.role} is not authorized to access this route`,
        data: null,
      });
    }
    next();
  };
};

/**
 * Role auth for location
 * @access private role["LOCATION"]
 * @url    none
 */
module.exports.authorizeLocation = (...roles) => {
  return (request, response, next) => {
    if (!roles.includes(request.location.role)) {
      return response.status(401).json({
        success: false,
        message: `User role ${request.location.role} is not authorized to access this route`,
        data: null,
      });
    }
    next();
  };
};

/**
 * Role auth for employee
 * @access private role["EMPLOYEE"]
 * @url    none
 */
module.exports.authorizeEmployee = (...roles) => {
  return (request, response, next) => {
    if (!roles.includes(request.employee.role)) {
      return response.status(401).json({
        success: false,
        message: `User role ${request.employee.role} is not authorized to access this route`,
        data: null,
      });
    }
    next();
  };
};
