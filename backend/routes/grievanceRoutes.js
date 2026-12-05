const express = require('express')
const router = express.Router()
const { createGrievance, getGrievances, updateGrievanceStatus } = require('../controllers/grievanceController')
const { protect, admin } = require('../middleware/authMiddleware')

router.route('/').post(protect, createGrievance).get(protect, getGrievances)
router.put('/:id', protect, admin, updateGrievanceStatus)

module.exports = router
