const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { AWS_BUCKET, AWS_REGION } = require("../../configs/config")
const s3 = require("./s3");
const ErrorResponse = require('../../utils/errorResponse');


exports.uploadFileToS3 = async(params) => {

    if (!s3 || !AWS_BUCKET) {
        throw new ErrorResponse('Failed to upload image! AWS is not configured', 500)
    }

    try{

        let body = params.Body
        // PutObject needs a known length, so read streams into a buffer
        if (body && typeof body.pipe === 'function') {
            const chunks = []
            for await (const chunk of body) chunks.push(chunk)
            body = Buffer.concat(chunks)
        }

        await s3.send(new PutObjectCommand({ ...params, Body: body, Bucket: AWS_BUCKET }))

        const location = `https://${AWS_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${encodeURI(params.Key)}`
        console.log(location)
        return location

    } catch(err){
        throw new ErrorResponse(`Failed to upload image! ${err}`,500)
    }

}
