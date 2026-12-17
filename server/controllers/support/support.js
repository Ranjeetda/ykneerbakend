const SupportModel = require("../../models/support");
const logger = require("../../utils/logger");

/**
 * This controller will submit a new complain or query to supplier from user
 * @access    public
 * @url       GET   /api/v1/support/:loactionId
 */
module.exports.addComplaint = async (request, response) => {
  try {
    const { locationId } = request.params;
    const { name, phone, description, entityType, entityId } = request.body;

    const support = await SupportModel.create({
      locationId,
      name: name,
      phone: phone,
      description: description,
      entityType: entityType,
      entityId: entityId,
    });

    return response.status(200).json({
      success: true,
      message: "Query registered",
      data: support,
    });
  } catch (error) {
    logger.error(
      `Server Error at addComplaint in support/support => Error : ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to add complaint!",
      data: error,
    });
  }
};

module.exports.getComplaints = async (request, response) => {
  try {
    const { entityType } = request.body;

    const complaints = await SupportModel.find({
      entityType: entityType,
      isDeleted: false,
    });

    return response.status(200).json({
      success: true,
      message: "Complaint founded Successfully!",
      data: complaints,
    });
  } catch (error) {
    logger.error(
      `Server Error at getComplaints in support/support => Error : ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to get complaints!",
      data: error,
    });
  }
};

module.exports.resolveComplaint = async (request, response) => {
  try {
    const { complaintId } = request.params;
    const resolvedComplaint = await SupportModel.findOneAndUpdate(
      { _id: complaintId },
      {
        $set: {
          isResolved: true,
        },
      },
      { new: true }
    );

    return response.status(200).json({
      success: true,
      message: "Complaint marked as resolved!",
      data: resolvedComplaint,
    });
  } catch (error) {
    logger.error(
      `Server Error at resolveComplaints in support/support => Error : ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to resolve complaint!",
      data: error,
    });
  }
};

/**
 * This controller will fetch the customercare phone number with company name and addresss
 * @access    public
 * @url       GET   /api/v1/support/customercare-company-details
 */
module.exports.getCusmerCarePhoneNumberCompanyNameAndAddress = async (
  request,
  response,
  next
) => {
  try {
 const data = {
      customerCare: "+919319997116",
      customerSupport: "+91-9319997116",
      email: "contact@yatiken.com",
      emailSupport: "contact@yatiken.com",
      companyName: "YkNeer Private Limited",
      address: "K-1801, Ajnara Daffodil, Sector 137, Noida, Uttar Pradesh 201305",
      latitude: "28.5069706",
      longitude: "77.4081911",
    };
    return response.status(200).json({
      success: true,
      message: "customercare fetch successfully!",
      data: data,
    });
  } catch (error) {
    logger.error(
      `Server Error at getCusmerCarePhoneNumber in support/support => Error : ${error}`
    );
    return response.status(500).json({
      success: false,
      message: "Failed to get cusmoter care phone number!",
      data: error,
    });
  }
};
