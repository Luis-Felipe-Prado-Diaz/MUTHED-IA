const express = require('express')
const router = express.Router()
const controller = require('../../controllers/worker/conversation-controller.js')

router.get('/:id', controller.findById)
router.get('/', controller.findAll)

module.exports = router