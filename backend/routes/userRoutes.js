const express = require('express')
const router = express.Router()
const {
  registerUser,
  loginUser,
  getMe,
  getAgents,
  updateAgent,
} = require('../controllers/userController')

const { protect, admin } = require('../middleware/authMiddleware')

router.post('/', registerUser)
router.post('/login', loginUser)
router.get('/me', protect, getMe)
router.get('/agents', protect, admin, getAgents)
router.put('/agents/:id', protect, admin, updateAgent)

module.exports = router
