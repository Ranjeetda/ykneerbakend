const QRCode = require('qrcode')

/**
 * This takes a text and generates a QRCode having that text.
 * @access    private
 * @params    text
 * @url       none
 * */
module.exports.generateQRCode = async (text) => {
  try {
    return await QRCode.toDataURL(text)
  } catch (error) {
    console.log(
      'Error at generateQRCode in utils/qrGenerator => Error : ',
      error,
    )
  }
}
