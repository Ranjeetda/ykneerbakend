const cancellationPolicyModel = require("../../models/cancellationPolicy");
const CanReturnPolicyModel = require("../../models/can-return-policy");
const mongoose = require("mongoose");

/**
 * This controller adds a new cancellation policy to the DB
 * @access    private
 * @url       POST /api/v1/cancellation-policy
 */
module.exports.addCancellationPolicy = async (request, response) => {
  const { heading, policy } = request.body;

  const cancellationPolicy = await cancellationPolicyModel.create({
    heading,
    policy,
  });

  if (!cancellationPolicy) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new Cancellation Policy!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "cancellation policy created successfully!",
    data: cancellationPolicy,
  });
};

/**
 * This controller gets a cancellation policy from DB
 * @access    private
 * @url       GET /api/v1/cancellation-policy/get-cancellation-policy
 */
module.exports.getCancellationpolicy = async (request, response) => {
  const cancellationPolicy = await cancellationPolicyModel.find();
  const canReturnPolicy = await CanReturnPolicyModel.find();

  if (!cancellationPolicy) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch cancellation policy!",
      data: null,
    });
  }
  if (!canReturnPolicy) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch can return policy!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    cancellationMessage: "cancellation policy fetched successfully!",
    cancellationPolicy: cancellationPolicy,
    canReturnMessage: "can return policy fetched successfully!",
    canReturnPolicy: canReturnPolicy,
  });
};
