const express = require('express')
const router = express.Router()
const { createHelpMessage, getHelpMessages } = require('../controllers/helpController')
const { protect, admin } = require('../middleware/authMiddleware')

router.post('/', createHelpMessage) // anyone can send a message
router.get('/', protect, admin, getHelpMessages) // only admins can read them

module.exports = router
