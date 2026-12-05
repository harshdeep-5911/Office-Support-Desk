const asyncHandler = require('express-async-handler')
const Grievance = require('../models/Grievance')
const crypto = require('crypto')
const { GRIEVANCE_STATUSES } = require('../models/Grievance')

// Keyed hash of a user id. Anonymous grievances store this instead of the user, so the sender can
// still find theirs, but the stored data alone doesn't say who sent it.
const reporterKey = (userId) =>
  crypto
    .createHmac('sha256', process.env.GRIEVANCE_SECRET || process.env.JWT_SECRET)
    .update(`grievance:${userId}`)
    .digest('hex')

// What the browser gets. Admins never see who sent an anonymous grievance; the sender
// sees `mine: true` on their own.
const toClient = (g, req) => {
  const out = g.toObject ? g.toObject() : { ...g }
  const mine = out.anonymous ? out.reporterKey === reporterKey(req.user.id) : String(out.user?._id || out.user) === req.user.id
  delete out.reporterKey
  if (out.anonymous) delete out.user
  return { ...out, mine }
}

// @desc    Submit a grievance
// @route   POST /api/grievances
// @access  Private
const createGrievance = asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim()
  const description = String(req.body.description || '').trim()
  if (!title || !description) {
    res.status(400)
    throw new Error('Title and description are required')
  }

  const anonymous = req.body.anonymous === true
  const grievance = await Grievance.create({
    title: title.slice(0, 120),
    description: description.slice(0, 2000),
    anonymous,
    ...(anonymous ? { reporterKey: reporterKey(req.user.id) } : { user: req.user.id }),
  })
  res.status(201).json({ message: 'Grievance submitted successfully', data: { ...toClient(grievance, req), mine: true } })
})

// @desc    List grievances: your own, or every grievance for admins
// @route   GET /api/grievances
// @access  Private
const getGrievances = asyncHandler(async (req, res) => {
  const filter = req.user.isAdmin ? {} : { $or: [{ user: req.user.id }, { reporterKey: reporterKey(req.user.id) }] }
  const grievances = await Grievance.find(filter).select('+reporterKey').sort({ createdAt: -1 }).populate('user', 'name email')
  res.status(200).json({ data: grievances.map((g) => toClient(g, req)) })
})

// @desc    Change a grievance's status
// @route   PUT /api/grievances/:id
// @access  Admin
const updateGrievanceStatus = asyncHandler(async (req, res) => {
  const { status } = req.body
  if (!GRIEVANCE_STATUSES.includes(status)) {
    res.status(400)
    throw new Error(`Status must be one of: ${GRIEVANCE_STATUSES.join(', ')}`)
  }

  const grievance = await Grievance.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  )
    .select('+reporterKey')
    .populate('user', 'name email')
    .catch(() => null)
  if (!grievance) {
    res.status(404)
    throw new Error('Grievance not found')
  }
  res.status(200).json({ message: 'Grievance status updated', data: toClient(grievance, req) })
})

module.exports = { createGrievance, getGrievances, updateGrievanceStatus }
