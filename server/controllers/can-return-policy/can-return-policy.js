const CanReturnPolicyModel = require("../../models/can-return-policy");
const mongoose = require("mongoose");

/**
 * This controller adds a new can return policy to the DB
 * @access    private
 * @url       POST /api/v1/can-return-policy
 */
module.exports.addCanReturnPolicy = async (request, response) => {
  const { heading, policy } = request.body;

  const canReturnPolicy = await CanReturnPolicyModel.create({
    heading,
    policy,
  });

  if (!canReturnPolicy) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new can return Policy!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "can return policy created successfully!",
    data: canReturnPolicy,
  });
};

/**
 * This controller gets a can return policy from DB
 * @access    private
 * @url       GET /api/v1/can-return-policy
 */
module.exports.getCanReturnPolicy = async (request, response) => {
  const canReturnPolicy = await CanReturnPolicyModel.find();

  if (!canReturnPolicy) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch cancellation policy!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "cancellation policy fetched successfully!",
    data: canReturnPolicy,
  });
};
