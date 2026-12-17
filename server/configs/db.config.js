const mongoose = require('mongoose')
const config = require('./config')
const logger = require('../utils/logger')

const db = mongoose.connect(
  `${config.DATABASE_URI}`,
  {
    // useNewUrlParser: true,
    // useUnifiedTopology: true,
  }
)
  .then((database) => {
    console.log(
      `Database Connection Successfully! : ${database.connections[0].name}`,
    )
  })
  .catch((err) => {
    logger.error(`Database Connection Error : ${err}`)
  })

module.exports = db
