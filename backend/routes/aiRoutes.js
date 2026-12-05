const express = require('express')
const router = express.Router()
const { triage } = require('../controllers/aiController')
const { protect } = require('../middleware/authMiddleware')

router.post('/triage', protect, triage)

module.exports = router
