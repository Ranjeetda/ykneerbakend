const bcrypt = require('bcrypt')

/**
 * This function helps to convert a normal password text to hashed password that needs to be stored into the database.
 * @params    password
 * @returns   hashedPassword
 * @access    private
 * @url       none
 */
module.exports.generateHashPassword = async (password) => {
  try {
    return await bcrypt.hash(password, 10)
  } catch (error) {
    console.log(
      'Error at generateHashPassword in utils/hashPassword =>  Error : ',
      error,
    )
  }
}
