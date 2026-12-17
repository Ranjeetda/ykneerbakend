//asdf -new file
const LocationModel = require('../models/location')
const UserModel = require('../models/user')
const ReferralModel = require('../models/referral');

/**
 * This function generates a Location code of length 6
 * @returns String of length 6
 */

module.exports.generateReferalCode = async () => {
  try {
    let result = ''
    while (true) {
      result = ''
      let characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      let charactersLength = characters.length
      for (let i = 0; i < 6; i++) {
        result += characters.charAt(
          Math.floor(Math.random() * charactersLength),
        )
      }

      const foundReferral = await ReferralModel.findOne({
        referralCode: result,
      })

      if (!foundReferral) {
        break
      }
    }

    return result
  } catch (error) {
    console.log(
      'Error at generateLocationCode in utils/referralCode => Error : ',
      error,
    )
  }
}
