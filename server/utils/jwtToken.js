const jwt = require('jsonwebtoken')
const config = require('../configs/config')
/**
 * This takes a text | Object | String and returns a jwt token.
 * @param   data
 * @returns jwt token
 * @access  private
 * @url     none
 */
module.exports.generateJWTToken = async (data) => {
  try {
    return await jwt.sign(JSON.stringify(data), config.JWT_AUTH_TOKEN)
  } catch (error) {
    console.log(
      'Error at generateJWTToken in utils/jwtToken => Error : ',
      error,
    )
  }
}
