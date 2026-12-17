const LocationModel = require("../../models/location");
const NotificationModel = require("../../models/notification");
const SupplierModel = require("../../models/supplier");
const DeliveryBoyModel = require("../../models/deliveryBoy");
const { generateHashPassword } = require("../../utils/hashPassword");
const notificationType = require("../../services/in-app-notification/notification-type-enum");
const NotificationMessage = require("../../services/push-notification/notification-message");

const {
  sendNotificationToMultiple,
} = require("../../services/push-notification/push-notification");
const { default: mongoose } = require("mongoose");

// Helper function to convert time to minutes
function getTimeInMinutes(time) {
  const [hours, minutes] = time.split(":");
  return parseInt(hours) * 60 + parseInt(minutes);
}

/**
 * This controller individual location details
 * @access public   role["LOCATION","USER","EMPLOYEE"]
 * @url  GET  /api/v1/location/:locationId
 */

// to get location of every supplier - qwerty
module.exports.getLatLongDetails = async (request, response, next) => {
  try {
    const supplierDetails = await LocationModel.find({});
    let result = await Promise.all(
      supplierDetails.map(async (supplier) => {
        //let supplierLocation = await LocationModel.findOne({ supplierId: supplier._id });

        //console.log(supplierLocation, "supplier Details");
        return {
          name: supplier.name ? supplier.name : "no name",
          phone: supplier.phone ? supplier.phone : "no phone",
          locationCode: supplier.locationCode
            ? supplier.locationCode
            : "no locationCode",
          latitude: supplier.latitude ? supplier.latitude : " no lat",
          longitude: supplier.longitude ? supplier.longitude : "long",
        };
      })
    );
    return response.status(200).json({
      success: true,
      message: "Location found Successfully!",
      data: result,
    });
  } catch (error) {
    console.log(
      "Server Error at getLatLongDetails in location/location.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get latitude and longitude of supplier",
      data: null,
    });
  }
};
///
module.exports.getLocationById = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    // Check if locationId is a valid ObjectId string
    if (!mongoose.isValidObjectId(locationId)) {
      return response.status(400).json({
        success: false,
        message: "Invalid locationId",
        data: null,
      });
    }

    const foundLocation = await LocationModel.findOne({
      _id: locationId,
      isDeleted: false,
    }).select([
      "-role",
      "-password",
      "-vehicles",
      "-securityDepositAmount",
      "-bankAccountNumber",
      "-bankAccountType",
      "-bankIFSCCode",
      "-UPIId",
    ]);

    if (!foundLocation) {
      return response.status(404).json({
        success: false,
        message:
          "Failed to find location or location with this Id does not exist!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Location found Successfully!",
      data: foundLocation,
    });
  } catch (error) {
    console.log(
      "Server Error at getLocationById in location/location.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get Location!",
      data: null,
    });
  }
};

/**
 * This controller will notify the supplier
 * @access public   role["LOCATION"]
 * @url  GET  /api/v1/location/nextSlot/:locationId
 */
module.exports.notifyNextSlotOpening = async (request, response, next) => {
  try {
    const locationId = request.params.locationId;
    const fetchedLocation = await LocationModel.findOne({
      _id: locationId,
      isDeleted: false,
    });
    if (!fetchedLocation) {
      return response.status(404).json({
        success: false,
        message: "Location not exist",
        data: null,
      });
    }
    const allSlots = fetchedLocation.timeSlots;
    const date1 = new Date(Date.now());
    for (let i = 0; i < allSlots.length; i++) {
      const date2 = new Date(allSlots[i]);
      const date3 = date1 - date2;
      if (date3 == 3600000) {
        // notify supplier
        const supplierNewSlotAlotted = new NotificationMessage(
          "New slot",
          "New slot alotted"
        );
        await NotificationModel.create({
          title: supplierNewSlotAlotted.title,
          body: supplierNewSlotAlotted.body,
          notificationType: "LOCATION",
          identifier: location._id,
        });

        await sendNotificationToMultiple(
          location.firebaseToken,
          supplierNewSlotAlotted
        );

        return response.status(200).json({
          success: true,
          message: "Notified successfully",
          data: null,
        });
      }
    }
    return response.status(200).json({
      success: true,
      message: "",
      data: null,
    });
  } catch (error) {
    console.log(
      "Server Error at notifyNextSlotOpening in location/location.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to notify next slot!",
      data: null,
    });
  }
};

exports.getNotificationByLocationId = async (request, response) => {
  const { locationId } = request.params;

  try {
    const notifications = await NotificationModel.find({
      $or: [
        { notificationType: notificationType.ALL_LOCATION },
        {
          $and: [
            { notificationType: notificationType.LOCATION },
            { identifier: locationId },
          ],
        },
      ],
    }).sort({ createdAt: -1 });

    return response.status(200).json({
      success: true,
      message: "Supplier notifications",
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
 * This controller will update location details and add new slots
 * @access public   role["LOCATION"]
 * @url  PUT  /api/v1/locations/:locationId
 */
module.exports.updateLocationDetails = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { email, fastDeliveryCharges, securityDepositAmount, slots } =
      request.body;

    // Fetch the existing location data from the database
    const existingLocation = await LocationModel.findById(locationId);

    // Combine existing and new slots
    const combinedSlots = [...existingLocation.slots, ...(slots || [])];

    // Check if slots array is empty
    if (combinedSlots.length === 0) {
      // Add a new slot directly
      combinedSlots.push({
        startTime: "00:00",
        endTime: "01:00",
        isActive: true,
      });
    } else {
      // Sort slots based on start time
      combinedSlots.sort((a, b) => {
        const startTimeA = new Date(`01/01/2023 ${a.startTime}`);
        const startTimeB = new Date(`01/01/2023 ${b.startTime}`);
        return startTimeA - startTimeB;
      });

      // Check for slot overlap
      let isOverlap = false;
      for (let i = 0; i < combinedSlots.length - 1; i++) {
        const currentSlot = combinedSlots[i];
        const nextSlot = combinedSlots[i + 1];

        if (currentSlot.isActive && nextSlot.isActive) {
          const currentSlotStartMinutes = getTimeInMinutes(
            currentSlot.startTime
          );
          const currentSlotEndMinutes = getTimeInMinutes(currentSlot.endTime);
          const nextSlotStartMinutes = getTimeInMinutes(nextSlot.startTime);
          const nextSlotEndMinutes = getTimeInMinutes(nextSlot.endTime);

          if (
            currentSlotEndMinutes > nextSlotStartMinutes ||
            currentSlotStartMinutes === nextSlotStartMinutes ||
            currentSlotEndMinutes === nextSlotEndMinutes
          ) {
            isOverlap = true;
            break; // Stop checking further as overlap detected
          }
        }
      }

      if (isOverlap) {
        return response.status(400).json({
          success: false,
          message: "Slot timings overlap",
          data: null,
        });
      }
    }

    // Update slot names based on new indexes
    const updatedSlots = combinedSlots.map((slot, index) => ({
      ...slot,
      slotName: `Slot ${index + 1}`,
    }));

    // Update the location data
    existingLocation.email = email;
    existingLocation.slots = updatedSlots;
    existingLocation.fastDeliveryCharges = fastDeliveryCharges;
    existingLocation.securityDepositAmount = securityDepositAmount;

    // Save the updated location data
    const updatedLocation = await existingLocation.save({ new: true });

    return response.status(200).json({
      success: true,
      message: "Details Updated Successfully!",
      data: updatedLocation,
    });
  } catch (error) {
    console.log("Server Error at updateLocationDetails:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update Location Details!",
      data: null,
    });
  }
};

/**
 * This controller updates the details of a specific time slot for a location
 * @access public   role["LOCATION"]
 * @url  PUT  /api/v1/locations/:locationId/updateSlot/:slotId
 */
module.exports.updateSlotDetails = async (request, response, next) => {
  try {
    const { locationId, slotId } = request.params;
    const { startTime, endTime, isActive } = request.body;

    // Fetch the existing location data from the database
    const existingLocation = await LocationModel.findById(locationId);

    // Find the slot with the specified slotId
    const slotToUpdate = existingLocation.slots.find(
      (slot) => slot._id.toString() === slotId
    );

    if (!slotToUpdate) {
      return response.status(404).json({
        success: false,
        message: "Slot not found",
        data: null,
      });
    }

    // Check for time overlap with other slots
    const otherSlots = existingLocation.slots.filter(
      (slot) => slot._id.toString() !== slotId
    );
    const isTimeOverlap = otherSlots.some((slot) => {
      return (
        (startTime >= slot.startTime && startTime < slot.endTime) ||
        (endTime > slot.startTime && endTime <= slot.endTime) ||
        (startTime <= slot.startTime && endTime >= slot.endTime)
      );
    });

    if (isTimeOverlap) {
      return response.status(400).json({
        success: false,
        message: "Slot timings cannot overlap with other slots",
        data: null,
      });
    }

    // Update the specified fields for the slot
    slotToUpdate.startTime = startTime || slotToUpdate.startTime;
    slotToUpdate.endTime = endTime || slotToUpdate.endTime;
    slotToUpdate.isActive =
      isActive !== undefined ? isActive : slotToUpdate.isActive;

    // Sort the slots based on start time
    existingLocation.slots.sort((a, b) => {
      const startTimeA = new Date(`01/01/2023 ${a.startTime}`);
      const startTimeB = new Date(`01/01/2023 ${b.startTime}`);
      return startTimeA - startTimeB;
    });

    // Update the slot names
    existingLocation.slots.forEach((slot, index) => {
      slot.slotName = `Slot ${index + 1}`;
    });

    // Save the updated location data
    const updatedLocation = await existingLocation.save();

    return response.status(200).json({
      success: true,
      message: "Slot details updated successfully",
      data: updatedLocation,
    });
  } catch (error) {
    console.log("Server Error at updateSlotDetails:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update slot details",
      data: null,
    });
  }
};

/**
 * This controller will update location details
 * @access public   role["LOCATION"]
 * @url  PUT  /api/v1/location/:locationId/finance
 */
module.exports.updateLocationFinanceDetails = async (
  request,
  response,
  next
) => {
  try {
    const { locationId } = request.params;
    const {
      bankAccountNumber,
      bankAccountType,
      bankIFSCCode,
      UPIId,
      aadhar,
      panNumber,
      panName,
      gstinNumber,
      supplierId,
    } = request.body;

    const updatedLocation = await LocationModel.findOneAndUpdate(
      {
        _id: locationId,
      },
      {
        $set: {
          bankAccountNumber,
          bankAccountType,
          bankIFSCCode,
          UPIId,
          aadhar,
          panNumber,
          panName,
          gstinNumber,
        },
      },
      {
        new: true,
      }
    );

    if (!updatedLocation) {
      return response.status(500).json({
        success: false,
        message: "Failed to update Details!",
        data: null,
      });
    }

    const updatedSupplier = await SupplierModel.findOneAndUpdate(
      {
        _id: supplierId,
      },
      {
        $set: {
          aadhar,
          panNumber,
          panName,
          gstinNumber,
        },
      },
      {
        new: true,
      }
    );

    if (!updatedSupplier) {
      return response.status(500).json({
        success: false,
        message: "Failed to update Details!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Details Updated Successfully!",
      data: { locationData: updatedLocation, supplierData: updatedSupplier },
    });
  } catch (error) {
    console.log(
      "Server Error at updateLocationFinanceDetails in location/location.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update Location Details!",
      data: null,
    });
  }
};

/**
 * This controller will update delivery boy details
 * @access public   role["LOCATION"]
 * @url  PUT  /api/v1/location/:locationId/deliveryBoy/:deliveryPartnerId
 */
module.exports.updateDeliveryBoyOfLocationDetails = async (
  request,
  response,
  next
) => {
  try {
    const { locationId, employeeId } = request.params;
    let { name, phone, email, password, address } = request.body;

    if (password) {
      password = await generateHashPassword(password);
    }
    const updatedDeliveryBoy = await DeliveryBoyModel.findOneAndUpdate(
      {
        _id: employeeId,
      },
      {
        $set: {
          name,
          phone,
          email,
          password,
          address,
        },
      },
      {
        new: true,
      }
    );

    if (!updatedDeliveryBoy) {
      return response.status(500).json({
        success: false,
        message: "Failed to update Details!",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "Details Updated Successfully!",
      data: updatedDeliveryBoy,
    });
  } catch (error) {
    console.log(
      "Server Error at updateDeliveryBoyOfLocationDetails in location/location.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to update delivery boy Details!",
      data: null,
    });
  }
};

/**
 * This controller will fetch slots of a particulation location
 * @access public   role["CUSTOMER"]
 * @url  GET  /api/v1/locations/:locationId/getSlots
 */
module.exports.getActiveSlotsByLocationId = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    // Fetch the location data from the database based on the locationId
    const location = await LocationModel.findById(locationId);

    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    // Extract the active slots from the location data
    const activeSlots = location.slots.filter((slot) => slot.isActive);

    return response.status(200).json({
      success: true,
      message: "Active slots retrieved successfully",
      data: activeSlots,
    });
  } catch (error) {
    console.log("Server Error at getActiveSlotsByLocationId:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch active slots",
      data: null,
    });
  }
};

/**
 * This controller will fetch all slots of a particular location
 * @access public   role["SUPPLIER"]
 * @url  GET  /api/v1/locations/:locationId/getAllSlots
 */
module.exports.getAllSlotsByLocationId = async (request, response, next) => {
  try {
    const { locationId } = request.params;

    // Fetch the location data from the database based on the locationId
    const location = await LocationModel.findById(locationId);

    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    // Retrieve all slots from the location data
    const allSlots = location.slots;

    return response.status(200).json({
      success: true,
      message: "All slots retrieved successfully",
      data: allSlots,
    });
  } catch (error) {
    console.log("Server Error at getAllSlotsByLocationId:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to fetch all slots",
      data: null,
    });
  }
};

/**
 * This controller will delete a slot from the slots array of a particular location
 * @access public   role["SUPPLIER"]
 * @url  DELETE  /api/v1/locations/:locationId/deleteSlot
 */
module.exports.deleteSlotByLocationId = async (request, response, next) => {
  try {
    const { locationId } = request.params;
    const { slotId } = request.body;

    // Fetch the location data from the database based on the locationId
    const location = await LocationModel.findById(locationId);

    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    // Find the index of the slot to be deleted in the slots array
    const slotIndex = location.slots.findIndex(
      (slot) => `${slot._id}` === slotId
    );

    if (slotIndex === -1) {
      return response.status(404).json({
        success: false,
        message: "Slot not found",
        data: null,
      });
    }

    // Remove the slot from the slots array
    location.slots.splice(slotIndex, 1);

    // Update the slot names
    for (let i = 0; i < location.slots.length; i++) {
      location.slots[i].slotName = `Slot ${i + 1}`;
    }

    // Save the updated location data with the new: true option
    const updatedLocation = await location.save({ new: true });

    return response.status(200).json({
      success: true,
      message: "Slot deleted successfully",
      data: updatedLocation,
    });
  } catch (error) {
    console.log("Server Error at deleteSlotByLocationId:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to delete the slot",
      data: null,
    });
  }
};


// the below code need modification- By Subhajit- 17-07-2023
/**
 * This controller will fwtch all the location name and Id
 * @access public   role["SUPPLIER"]
 * @url  GET  /api/v1/locations/all-location
 */
module.exports.getAllLocation = async (request, response, next) => {
  try {
    const location = await LocationModel.find({
      isDeleted: false,
    }).select("name _id");

    if (!location) {
      return response.status(404).json({
        success: false,
        message: "Location not found",
        data: null,
      });
    }

    return response.status(200).json({
      success: true,
      message: "fetch all location successfully",
      data: location,
    });
  } catch (error) {
    console.log("Server Error at deleteSlotByLocationId:", error);
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to delete the slot",
      data: null,
    });
  }
};
