const mongoose = require("mongoose");
const SecurityMoneyAndcanReturnPolicyModel = require("../../models/security-money-can-return-policy");

/**
 * This controller adds a new security money and cans return policy to the DB
 * @access    private
 * @url       POST /api/v1/securityandcanretrunpolicy/:locationId/add-securiry-cans-return-policy
 */
module.exports.addSecurityMoneyAndCanReturnPolicy = async (
  request,
  response
) => {
  const { locationId } = request.params;
  const { heading, policy } = request.body;

  const securityMoneyAndCanReturnPolicy =
    await SecurityMoneyAndcanReturnPolicyModel.create({
      heading,
      policy,
      locationId,
    });

  if (!securityMoneyAndCanReturnPolicy) {
    return response.status(500).json({
      success: false,
      message: "Failed to create a new Security Money and can return Policy!",
      data: null,
    });
  }
  return response.status(201).json({
    success: true,
    message: "Security Money and can return policy created successfully!",
    data: securityMoneyAndCanReturnPolicy,
  });
};

/**
 * This controller gets a can return policy from DB
 * @access    private
 * @url       POST   /api/v1/securityandcanretrunpolicy/:locationId/get-securiry-cans-return-policy
 */
module.exports.getSecurityMoneyAndCanReturnPolicy = async (
  request,
  response
) => {
  const { locationId } = request.params;
  const securityMoneyAndCanReturnPolicy =
    await SecurityMoneyAndcanReturnPolicyModel.findOne({
      locationId: locationId,
    });

  if (!securityMoneyAndCanReturnPolicy) {
    return response.status(404).json({
      success: false,
      message: "Failed to fetch cancellation policy!",
      data: null,
    });
  }
  return response.status(200).json({
    success: true,
    message: "cancellation policy fetched successfully!",
    data: securityMoneyAndCanReturnPolicy,
  });
};
