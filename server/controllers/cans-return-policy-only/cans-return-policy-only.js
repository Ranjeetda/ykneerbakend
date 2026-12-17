const CanReturnPolicyOnlyModel = require("../../models/can-return-policy-only");
const mongoose = require("mongoose");

/**
 * This controller adds a new cancellation policy to the DB
 * @access    private
 * @url       POST /api/v1/can-return-policy-only/add-can-return-policy
 */
module.exports.addCansReturnPolicyOnly = async (request, response) => {
  const { heading, policy } = request.body;

  const canReturnPolicyOnly = await CanReturnPolicyOnlyModel.create({
    heading,
    policy,
  });

  if (!canReturnPolicyOnly) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new Can Return Policy!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "can return policy created successfully!",
    data: canReturnPolicyOnly,
  });
};

/**
 * This controller gets a cancellation policy from DB
 * @access    private
 * @url       GET /api/v1/can-return-policy-only/get-can-return-policy
 */
module.exports.getCansReturnPolicyOnly = async (request, response) => {
  const canReturnPolicyOnly = await CanReturnPolicyOnlyModel.find();

  if (!canReturnPolicyOnly) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch can return policy!",
      data: null,
    });
  }

  return response.status(200).json({
    success: true,
    canReturnMessage: "can return policy fetched successfully!",
    canReturnPolicy: canReturnPolicyOnly,
  });
};
