const bcrypt = require('bcrypt')
const moment = require('moment')
const { sendSms } = require('./sms')
const OtpModel = require('../../models/otp')
const ErrorResponse = require('../../utils/errorResponse')
const config = require('../../configs/config')

exports.sendOtp = async (receiver, code) => {
  if (config.DEFAULT_OTP) return true

  //sms template (msg)
  const { SMS_TEMPLATE:smsTemplate, OTP_EXPIRY:otpExpiry } = config

  if (!smsTemplate)
    throw new ErrorResponse('Failed to load env SMS_TEMPLATE ', 500)
  let sent
  try {
    const template = smsTemplate
    .replace('{#otp#}', code)
    .replace('{#validity#}',otpExpiry)

    sent = await sendSms(template, receiver)
  } catch (err) {
    console.log(err)
    throw new ErrorResponse(`Failed to send otp: ${err}`, 500)
  }
  if (!sent) return false
  return true
}
exports.generateCode = () => {
  if (config.DEFAULT_OTP) return config.DEFAULT_OTP

  const code = `${Math.floor(Math.random() * 10)}${Math.floor(
    Math.random() * 10,
  )}${Math.floor(Math.random() * 10)}${Math.floor(Math.random() * 10)}`
  return code
}

exports.verifyOtp = async (phone, code) => {
  try {
    const { OTP_EXPIRY: min } = config

    const otp = await OtpModel.findOne({
      identifier: phone,
      createdAt: {
        $gte: moment(new Date())
          .add(-1 * min, 'minute')
          .toDate(),
      },
    })
      .sort({ createdAt: -1 })
      .exec()

    if (!otp) return false

    const isMatch = await bcrypt.compare(code, otp.code)

    return isMatch
  } catch (e) {
    throw new ErrorResponse(`Failed to verify otp : ${e} `, 500)
  }
}
