const jwt = require('jsonwebtoken')
const asyncHandler = require('express-async-handler')
const User = require('../models/userModel')

// Admins are users with isAdmin: true in the database, or whose email is listed
// in ADMIN_EMAILS in backend/.env (handy for making your first admin).
const adminEmails = () =>
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

const isAdminUser = (user) => Boolean(user && (user.isAdmin || adminEmails().includes(user.email.toLowerCase())))

// Requires a valid "Authorization: Bearer <token>" header. Sets req.user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    res.status(401)
    throw new Error('Not authorized, please log in')
  }

  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET)
    req.user = await User.findById(decoded.id).select('-password')
  } catch (error) {
    res.status(401)
    throw new Error('Your session has expired, please log in again')
  }
  if (!req.user) {
    res.status(401)
    throw new Error('Not authorized')
  }
  req.user.isAdmin = isAdminUser(req.user)
  next()
})

// Use after protect: only admins may continue.
const admin = (req, res, next) => {
  if (req.user?.isAdmin) return next()
  res.status(403)
  throw new Error('Admins only')
}

module.exports = { protect, admin, isAdminUser }
