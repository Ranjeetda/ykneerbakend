const express = require('express')
const router = express.Router()

const { addImage, getImageLink } = require('../controllers/image/image')

router.post('/', addImage)

module.exports = router
