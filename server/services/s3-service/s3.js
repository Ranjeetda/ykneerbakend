const { S3Client } = require('@aws-sdk/client-s3');
const config  = require("../../configs/config")

const {
    AWS_ACCESS_KEY,
    AWS_SECRET,
    AWS_REGION
} = config

// null when AWS is not configured, so the server can still start
const s3 = AWS_ACCESS_KEY && AWS_SECRET && AWS_REGION
    ? new S3Client({
        region: AWS_REGION,
        credentials: { accessKeyId: AWS_ACCESS_KEY, secretAccessKey: AWS_SECRET },
    })
    : null;

module.exports = s3;
