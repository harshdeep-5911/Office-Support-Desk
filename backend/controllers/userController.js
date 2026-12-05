const asyncHandler = require('express-async-handler')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const User = require('../models/userModel')
const { isAdminUser } = require('../middleware/authMiddleware')
const { findAgents, workload } = require('../utils/agents')
const { TICKET_CATEGORIES } = require('../models/ticketModel')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' })

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  isAdmin: isAdminUser(user),
  token: generateToken(user._id),
})

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  if (!name || !email || !password) {
    res.status(400)
    throw new Error('Please include all fields')
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400)
    throw new Error('Please enter a valid email address')
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    res.status(400)
    throw new Error('Password must be at least 8 characters with a letter and a number')
  }

  if (await User.findOne({ email })) {
    res.status(400)
    throw new Error('An account with this email already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const user = await User.create({ name, email, password: hashedPassword })

  if (!user) {
    res.status(400)
    throw new Error('Invalid user data')
  }
  res.status(201).json(userResponse(user))
})

// @desc    Login a user
// @route   POST /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  // Case-insensitive, so accounts created with capital letters still match
  const user = await User.findOne({ email }).collation({ locale: 'en', strength: 2 })

  if (user && (await bcrypt.compare(password, user.password))) {
    res.status(200).json(userResponse(user))
  } else {
    res.status(401)
    throw new Error('Invalid email or password')
  }
})

// @desc    Get current user
// @route   GET /api/users/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    id: req.user._id,
    email: req.user.email,
    name: req.user.name,
    isAdmin: req.user.isAdmin,
  })
})

// @desc    Support agents (admins) that tickets can be assigned to, with their categories and open tickets
// @route   GET /api/users/agents
// @access  Admin
const getAgents = asyncHandler(async (req, res) => {
  const agents = await findAgents()
  const load = await workload(agents.map((a) => a._id))
  res.json(agents.map((a) => ({ ...a, categories: a.categories || [], openTickets: load.get(String(a._id))?.open || 0 })))
})

// @desc    Set which ticket categories an agent handles (empty = any). Used by auto-assignment.
// @route   PUT /api/users/agents/:id { categories: [] }
// @access  Admin
const updateAgent = asyncHandler(async (req, res) => {
  const categories = [...new Set([].concat(req.body.categories || []))].filter((c) => TICKET_CATEGORIES.includes(c))
  const agents = await findAgents()
  if (!agents.some((a) => String(a._id) === req.params.id)) {
    res.status(404)
    throw new Error('Agent not found')
  }
  await User.updateOne({ _id: req.params.id }, { $set: { categories } })
  res.json({ _id: req.params.id, categories })
})

module.exports = { registerUser, loginUser, getMe, getAgents, updateAgent }
