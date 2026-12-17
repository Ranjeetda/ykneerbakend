const appReviewModel = require("../../models/app-review");

module.exports.addReview = async (request, response) => {
  const { entityId, entityType, remarks, ratings } = request.body;

  await appReviewModel.create({
    entityId,
    entityType,
    remarks,
    ratings,
  });
};
