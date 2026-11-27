const express = require('express')
const router = express.Router()
const controller = require('../../controllers/worker/conversation-controller.js')

router.get('/:id', controller.findById)
router.get('/', controller.findAll)
router.delete('/:id', controller.remove)
router.put('/:id', controller.update)

module.exports = router