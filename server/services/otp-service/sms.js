const axios = require('axios')
const config = require("../../configs/config");
const ErrorResponse = require('../../utils/errorResponse');
exports.sendSms = async (message,to) => {
    const smsUrl = config.SMS_URL;
    if(!smsUrl){
        throw new ErrorResponse("Failed to load env SMS_URL",500)
    }
    const url = smsUrl 
        // replace receiver phone and msg in sms service url
        .replace('{#receiver#}',to)
        .replace('{#sms#}',message)
    

    var encodedUri = encodeURI(url)   
    encodedUri = encodedUri.replace('+','%2B'); 

        const response = await axios.get(encodedUri);

        return response.status === 200
}