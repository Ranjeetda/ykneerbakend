const LocationModel = require('../models/location')

/**
 * This function generates a Location code of length 4
 * @returns String of length 4
 */

module.exports.generateLocationCode = async () => {
  try {
    let result = ''
    while (true) {
      result = ''
      let characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      let charactersLength = characters.length
      for (let i = 0; i < 6; i++) {  //asdf
        result += characters.charAt(
          Math.floor(Math.random() * charactersLength),
        )
      }

      const foundLocation = await LocationModel.findOne({
        locationCode: result,
      })

      if (!foundLocation) {
        break
      }
    }

    return result
  } catch (error) {
    console.log(
      'Error at generateLocationCode in utils/storeCode => Error : ',
      error,
    )
  }
}
