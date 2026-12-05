const asyncHandler = require('express-async-handler')
const Note = require('../models/noteModel')
const Ticket = require('../models/ticketModel')
const notify = require('../utils/notify')

const findAllowedTicket = async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId).catch(() => null)
  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }
  if (ticket.user.toString() !== req.user.id && !req.user.isAdmin) {
    res.status(403)
    throw new Error('User not authorized')
  }
  return ticket
}

// @desc    Get notes for a ticket
// @route   GET /api/tickets/:ticketId/notes
// @access  Private (ticket owner or admin)
const getNotes = asyncHandler(async (req, res) => {
  await findAllowedTicket(req, res)
  const notes = await Note.find({ ticket: req.params.ticketId }).sort({ createdAt: 1 }).populate('user', 'name')
  res.status(200).json(notes)
})

// @desc    Add a note to a ticket. Notes written by admins are marked as staff replies.
// @route   POST /api/tickets/:ticketId/notes
// @access  Private (ticket owner or admin)
const addNote = asyncHandler(async (req, res) => {
  const ticket = await findAllowedTicket(req, res)
  const text = String(req.body.text || '').trim()
  if (!text) {
    res.status(400)
    throw new Error('Please add some text')
  }

  const isStaff = req.user.isAdmin && ticket.user.toString() !== req.user.id
  const note = await Note.create({
    text: text.slice(0, 2000),
    isStaff,
    staffId: isStaff ? req.user.id : undefined,
    ticket: ticket._id,
    user: req.user.id,
  })

  ticket.events.push({ type: 'note', by: req.user.id, to: isStaff ? 'staff' : 'user' })
  if (isStaff && !ticket.firstResponseAt) ticket.firstResponseAt = new Date()
  // A staff reply on a new ticket means someone is working on it.
  if (isStaff && ticket.status === 'new') {
    ticket.events.push({ type: 'status', by: req.user.id, from: 'new', to: 'open' })
    ticket.status = 'open'
  }
  await ticket.save({ validateModifiedOnly: true })
  await ticket.populate([{ path: 'user', select: 'name email' }, { path: 'assignedTo', select: 'name email' }])
  notify.replyAdded(ticket, note, req.user)
  res.status(201).json(await note.populate('user', 'name'))
})

module.exports = { getNotes, addNote }
