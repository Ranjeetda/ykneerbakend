const config = require('../configs/config')

/**
 * This function calculates the percentage of the given value.
 * It is used to calculate the total earnings for the given amount.
 * @params    value
 * @returns   amount earned after our payout
 * @access    private
 * @url       none
 */
module.exports.calculateEarnings = async (value) => {
  try {
    const cut = (value * config.PER_MARGIN) / 100

    return (value - cut).toFixed(2)
  } catch (error) {
    console.log(
      'Error at calculateEarnings in utils/calculatePercentage =>  Error : ',
      error,
    )
  }
}
