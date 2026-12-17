const DeliveryBoyModel = require("../../models/deliveryBoy");
const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const NotificationMessage = require("../../services/push-notification/notification-message");
const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");

const { generateHashPassword } = require("../../utils/hashPassword");
/**
 * This controller adds a new delivery boy to individual location
 * @access public, role["LOCATION"]
 * @url POST  api/v1/employee
 */
/* module.exports.addDeliveryBoy = async (request, response, next) => {
  try {
    const { name, phone, email, password, gender, dob, address, aadhar } =
      request.body;
    const { supplierId: employerId, _id: locationId } = request.locationData;

    const hashedPassword = generateHashPassword(password);

    // creating DeliveryBoy
    const createdDeliveryBoy = await DeliveryBoyModel.create({
      name,
      phone,
      email,
      hashedPassword,
      gender,
      dob,
      address,
      aadhar,
      employerId,
      locationId,
    });

    if (!createdDeliveryBoy) {
      return response.status(200).json({
        success: false,
        message: "Failed to create a new delivery Boy!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Delivery Boy created successfully!",
      data: createdDeliveryBoy,
    });
  } catch (error) {
    console.log(
      "Server Error at addDeliveryBoy in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add deliveryBoy!",
      data: error,
    });
  }
};

*/

/**
 * This controller gets all the delivery boys of a individual location
 * @access public,  role["LOCATION"]
 * @url GET api/v1/employee/location/:locationId
 */
module.exports.getIndividualLocationDeliveryBoys = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;

    const fetchedDeliveryBoy = await DeliveryBoyModel.find({ locationId });

    if (!fetchedDeliveryBoy) {
      return response.status(404).json({
        success: false,
        message: "No Delivery Boys Found with this locationId",
        data: fetchedDeliveryBoy,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Delivery Boys found successfully!",
      data: fetchedDeliveryBoy,
    });
  } catch (error) {
    console.log(
      "Server Error at getIndividualLocationDeliveryBoys in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get deliveryBoy!",
      data: error,
    });
  }
};

/**
 * This controller gets all the delivery boys available at a individual location
 * @access public,  role["LOCATION"]
 * @url GET api/v1/employee/location/:locationId/available
 */
module.exports.getActiveDeliveryBoysOfLocation = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;

    const fetchedDeliveryBoy = await DeliveryBoyModel.find({
      $and: [{ locationId: locationId }, { available: true }],
    });

    if (!fetchedDeliveryBoy) {
      return response.status(404).json({
        success: false,
        message: "No Active Delivery Boys Found with this locationId",
        data: fetchedDeliveryBoy,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Delivery Boys found successfully!",
      data: fetchedDeliveryBoy,
    });
  } catch (error) {
    console.log(
      "Server Error at getIndividualLocationDeliveryBoys in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get deliveryBoy!",
      data: error,
    });
  }
};

/**
 * This controller fetches details of individual delivery boy by Id
 * @access  public, role["USER","EMPLOYEE","LOCATION"]
 * @url GET api/v1/employee/:employeeId
 */
module.exports.getDeliveryBoysById = async (request, response, next) => {
  try {
    const { employeeId } = request.params;

    const fetchedDeliveryBoy = await DeliveryBoyModel.findOne({
      _id: employeeId,
    });

    if (!fetchedDeliveryBoy) {
      return response.status(404).json({
        success: false,
        message: "No Delivery Boys Found with this Id!",
        data: fetchedDeliveryBoy,
      });
    }
    return response.status(200).json({
      success: true,
      message: "Delivery Boys found successfully!",
      data: fetchedDeliveryBoy,
    });
  } catch (error) {
    console.log(
      "Server Error at getDeliveryBoysById in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get DeliveryBoys!",
      data: error,
    });
  }
};

/**
 * This controllers deletes the individual delivery boy by employeeId
 * @access  public  role["LOCATION"]
 * @url DELETE  api/v1/employee/:employeeId
 */
module.exports.deleteDeliveryBoyById = async (request, response, next) => {
  try {
    const { employeeId } = request.params;

    // removing deliveryBoy
    const deliveryBoyDeleted = await DeliveryBoyModel.findOneAndUpdate(
      {
        _id: employeeId,
      },
      {
        $set: { isDeleted: true },
      }
    );

    if (!deliveryBoyDeleted) {
      return response.status(500).json({
        success: false,
        message: "Failed to delete the delivery boy or delivery boy not found!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Delivery boy Deleted Successfully!",
      data: null,
    });
  } catch (error) {
    console.log(
      "Server Error at deleteDeliveryBoyById in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to delete Delivery Boy!",
      data: error,
    });
  }
};

/**
 * This controllers deletes the individual delivery boy by employeeId
 * @access  public  role["LOCATION EMPLOYEE"]
 * @url PUT  api/v1/employee/:employeeId
 */
module.exports.updateStatus = async (request, response, next) => {
  try {
    const employeeId = request.params.employeeId;

    const { status } = request.body;

    const deliveryBoy = await DeliveryBoyModel.findOne({ _id: employeeId });

    if (!deliveryBoy) {
      return response.status(500).json({
        success: false,
        message: "Failed to update Status or Delivery boy not exist",
        data: error,
      });
    }

    const updateDeliveryBoy = await DeliveryBoyModel.findByIdAndUpdate(
      {
        _id: employeeId,
      },
      {
        $set: {
          available: status,
        },
      },
      {
        new: true,
      }
    );

    const location = await LocationModel.findOne({
      _id: deliveryBoy.locationId,
    }).select("firebaseToken");

    let supplierEmployeeStatusNotification;
    //send notification to supplier for delivery boy status
    if (!updateDeliveryBoy.available) {
      supplierEmployeeStatusNotification = new NotificationMessage(
        "Delivery boy unavailable ",
        `${deliveryBoy.name} Delivery Partner is not available for deliveries`
      );
    } else {
      supplierEmployeeStatusNotification = new NotificationMessage(
        "Delivery boy available",
        `${deliveryBoy.name} Delivery Partner is now available to take orders`
      );
    }
    //add notitfication for supplier
    await NotificationModel.create({
      title: supplierEmployeeStatusNotification.title,
      body: supplierEmployeeStatusNotification.body,
      notificationType: notificationType.LOCATION,
      identifier: location._id,
    });

    await sendNotificationToMultiple(
      location.firebaseToken,
      supplierEmployeeStatusNotification,
      "deliveryPartner"
    );

    return response.status(200).json({
      success: true,
      message: "Status Updated Successfully",
      data: null,
    });
  } catch (error) {
    console.log(
      "Server Error at updateStatus in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update status!",
      data: error,
    });
  }
};

exports.getNotificationByEmployeeId = async (request, response) => {
  const { employeeId } = request.params;

  try {
    const notifications = await NotificationModel.find({
      $or: [
        { notificationType: notificationType.ALL_EMPLOYEE },
        {
          $and: [
            { notificationType: notificationType.EMPLOYEE },
            { identifier: employeeId },
          ],
        },
      ],
    }).sort({ createdAt: -1 });

    return response.status(200).json({
      success: true,
      message: "Employee notifications",
      data: notifications,
    });
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Internal Server error ${err}`,
      data: null,
    });
  }
};

/**
 * This controllers updates the delivery Partner Details
 * @access  public
 * @url PUT  api/v1/employee/updateDeliveryPartnerDetails
 */
exports.updateDeliverPartnerDetails = async (request, response) => {
  try {
    const { password, confirmPassword, phoneNo, email } = request.body;
    if (!password && !confirmPassword && !phoneNo && !email) {
      return response.status(200).json({
        success: true,
        message: "Nothing To Update!",
        data: null,
      });
    }
    if (password !== confirmPassword) {
      return response.status(401).json({
        success: false,
        message: "Password and Confirm Did Not Match!",
        data: null,
      });
    }

    const newhashedPassword = await generateHashPassword(password);

    const updatedUser = await DeliveryBoyModel.findOneAndUpdate(
      { phone: phoneNo },
      {
        $set: {
          password: newhashedPassword,
          email: email,
        },
      },
      {
        new: true,
      }
    );

    if (!updatedUser) {
      return response.status(404).json({
        success: false,
        message: "User Does Not Exist!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Delivery Partner Updated Successfully!",
      data: updatedUser,
    });
  } catch (error) {
    console.log(
      "Server Error at updateDeliverPartnerDetails in deliveryBoy/deliveryBoy => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update DeliveryPartner Details!",
      data: error,
    });
  }
};
