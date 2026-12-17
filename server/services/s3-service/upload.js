

const { AWS_BUCKET} = require("../../configs/config")
const s3 = require("./s3");
const ErrorResponse = require('../../utils/errorResponse');


exports.uploadFileToS3 = async(params) => {
    
    try{

        params.Bucket = AWS_BUCKET; 

        const info = await s3.upload(params).promise()

        if(!info){
            throw new ErrorResponse(`Failed to upload image!`,500)
        }
        console.log(info.Location)
        return info.Location
        

    } catch(err){
        throw new ErrorResponse(`Failed to upload image! ${err}`,500)
    }

}