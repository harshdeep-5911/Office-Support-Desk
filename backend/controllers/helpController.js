const asyncHandler = require('express-async-handler')
const Help = require('../models/Help')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

// @desc    Send a "Contact us" message
// @route   POST /api/contact
// @access  Public
const createHelpMessage = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim()
  const message = String(req.body.message || '').trim()

  if (!name || !message) {
    res.status(400)
    throw new Error('Please enter your name and a message')
  }
  if (email && !EMAIL_RE.test(email)) {
    res.status(400)
    throw new Error('Please enter a valid email address')
  }

  const help = await Help.create({ name, email, message })
  res.status(201).json({ message: 'Message sent. We will get back to you soon.', data: help })
})

// @desc    Read contact messages
// @route   GET /api/contact
// @access  Admin
const getHelpMessages = asyncHandler(async (req, res) => {
  const helpMessages = await Help.find().sort({ createdAt: -1 })
  res.status(200).json({ data: helpMessages })
})

module.exports = { createHelpMessage, getHelpMessages }
