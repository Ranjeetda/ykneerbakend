const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const ErrorResponse = require('../../utils/errorResponse');
const config  = require("../../configs/config")

const {
    AWS_ACCESS_KEY,
    AWS_SECRET,
    AWS_REGION
} = config

if(!AWS_ACCESS_KEY||!AWS_REGION||!AWS_SECRET)
    throw new ErrorResponse("Missing parameter for aws ", 500)

const s3 = new S3Client({ region: AWS_REGION });
// Usage:
// await s3.send(new PutObjectCommand(params));

module.exports = s3;