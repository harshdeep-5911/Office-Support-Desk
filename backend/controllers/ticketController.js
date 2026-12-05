const asyncHandler = require('express-async-handler')
const mongoose = require('mongoose')
const Ticket = require('../models/ticketModel')
const User = require('../models/userModel')
const SelfSolved = require('../models/selfSolvedModel')
const { TICKET_CATEGORIES, PRIORITIES, STATUSES, dueDateFor } = require('../models/ticketModel')
const { pickAgent } = require('../utils/agents')
const { findSimilarSolved } = require('../utils/similar')
const notify = require('../utils/notify')

const PEOPLE = 'name email'
const withPeople = (query) => query.populate('user', PEOPLE).populate('assignedTo', PEOPLE).populate('events.by', 'name')

// Finds a ticket the current user may see: their own, or any ticket for admins.
const findAllowedTicket = async (req, res) => {
  const ticket = mongoose.isValidObjectId(req.params.id) ? await Ticket.findById(req.params.id) : null
  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }
  if (ticket.user.toString() !== req.user.id && !req.user.isAdmin) {
    res.status(403)
    throw new Error('Not authorized')
  }
  return ticket
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// @desc    List tickets with filters
// @route   GET /api/tickets?scope=mine|all|assigned&status=&priority=&category=&q=&overdue=true
// @access  Private (scope=all and scope=assigned are for admins)
const getTickets = asyncHandler(async (req, res) => {
  const { status, priority, category, q, overdue } = req.query
  const scope = req.user.isAdmin ? req.query.scope || (req.query.all === 'true' ? 'all' : 'mine') : 'mine'

  const filter = {}
  if (scope === 'mine') filter.user = req.user.id
  if (scope === 'assigned') filter.assignedTo = req.user.id
  if (scope === 'unassigned') filter.assignedTo = null
  if (STATUSES.includes(status)) filter.status = status
  if (PRIORITIES.includes(priority)) filter.priority = priority
  if (category) filter.product = category
  if (overdue === 'true') {
    filter.status = { $ne: 'closed' }
    filter.dueAt = { $lt: new Date() }
  }
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 80)), 'i')
    filter.$or = [{ title: rx }, { description: rx }]
  }

  const tickets = await withPeople(Ticket.find(filter).select('-events').sort({ createdAt: -1 }).limit(500))
  res.status(200).json(tickets)
})

// @desc    Get one ticket (with its timeline)
// @route   GET /api/tickets/:id
// @access  Private (owner or admin)
const getTicket = asyncHandler(async (req, res) => {
  const ticket = await findAllowedTicket(req, res)
  res.status(200).json(await withPeople(Ticket.findById(ticket._id)))
})

// @desc    Create new ticket
// @route   POST /api/tickets
// @access  Private
const createTicket = asyncHandler(async (req, res) => {
  const { product, description, aiAssisted } = req.body
  const title = String(req.body.title || '').trim().slice(0, 120)
  const priority = PRIORITIES.includes(req.body.priority) ? req.body.priority : 'medium'

  if (!product || !description?.trim()) {
    res.status(400)
    throw new Error('Please choose a category and describe the issue')
  }
  if (!TICKET_CATEGORIES.includes(product)) {
    res.status(400)
    throw new Error('Please choose a valid category')
  }

  // Goes straight to the least busy agent for this category (never to the person raising it).
  const agent = await pickAgent(product, { exclude: req.user.id })
  const events = [{ type: 'created', by: req.user.id, to: priority }]
  if (agent) events.push({ type: 'assigned', from: 'auto', to: agent.name })

  const ticket = await Ticket.create({
    title,
    product,
    description: description.trim(),
    priority,
    user: req.user.id,
    status: 'new',
    assignedTo: agent?._id || null,
    dueAt: dueDateFor(priority),
    aiAssisted: Boolean(aiAssisted),
    events,
  })
  const populated = await withPeople(Ticket.findById(ticket._id))
  if (agent) notify.ticketAssigned(populated, { actor: req.user, auto: true })
  res.status(201).json(populated)
})

// @desc    Solved tickets similar to what the user is typing, with how they were fixed
// @route   GET /api/tickets/similar?q=
// @access  Private
const getSimilar = asyncHandler(async (req, res) => {
  res.json(await findSimilarSolved(req.query.q, { isAdmin: req.user.isAdmin }))
})

// @desc    Record that a past fix solved the user's problem, so no ticket was needed
// @route   POST /api/tickets/self-solved { ticketId }
// @access  Private
const markSelfSolved = asyncHandler(async (req, res) => {
  const { ticketId } = req.body
  const ticket = mongoose.isValidObjectId(ticketId) ? await Ticket.findOne({ _id: ticketId, status: 'closed' }).select('product') : null
  if (!ticket) {
    res.status(404)
    throw new Error('Ticket not found')
  }
  await SelfSolved.create({ user: req.user.id, ticket: ticket._id, category: ticket.product })
  res.status(201).json({ success: true })
})

// @desc    Delete ticket
// @route   DELETE /api/tickets/:id
// @access  Private (owner or admin)
const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await findAllowedTicket(req, res)
  await ticket.deleteOne()
  res.status(200).json({ success: true })
})

// @desc    Update a ticket.
//          Owner: can close or reopen their ticket.
//          Admin: can also change priority and assign it to a support agent.
// @route   PUT /api/tickets/:id  { status?, priority?, assignedTo? }
// @access  Private
const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await findAllowedTicket(req, res)
  const { status, priority, assignedTo } = req.body
  const admin = req.user.isAdmin
  const before = { status: ticket.status, assignedTo: String(ticket.assignedTo || '') }
  const log = (type, from, to) => ticket.events.push({ type, by: req.user.id, from, to })

  if (status !== undefined && status !== ticket.status) {
    if (!STATUSES.includes(status)) {
      res.status(400)
      throw new Error(`Status must be one of: ${STATUSES.join(', ')}`)
    }
    if (!admin && !['closed', 'open'].includes(status)) {
      res.status(403)
      throw new Error('You can only close or reopen your ticket')
    }
    log('status', ticket.status, status)
    ticket.status = status
    ticket.resolvedAt = status === 'closed' ? new Date() : undefined
  }

  // Support can note how the ticket was fixed, so the next person with the same problem sees it.
  if (req.body.resolution !== undefined) {
    if (!admin) {
      res.status(403)
      throw new Error('Only support staff can write the resolution')
    }
    ticket.resolution = String(req.body.resolution || '').trim().slice(0, 1000)
  }

  if (priority !== undefined && priority !== ticket.priority) {
    if (!admin) {
      res.status(403)
      throw new Error('Only support staff can change priority')
    }
    if (!PRIORITIES.includes(priority)) {
      res.status(400)
      throw new Error(`Priority must be one of: ${PRIORITIES.join(', ')}`)
    }
    log('priority', ticket.priority, priority)
    ticket.priority = priority
    ticket.dueAt = dueDateFor(priority, ticket.createdAt) // SLA follows the new priority
    if (ticket.dueAt > new Date()) ticket.escalatedAt = undefined // back within its deadline
  }

  if (assignedTo !== undefined && String(assignedTo || '') !== String(ticket.assignedTo || '')) {
    if (!admin) {
      res.status(403)
      throw new Error('Only support staff can assign tickets')
    }
    let agentName = 'Unassigned'
    if (assignedTo) {
      const agent = mongoose.isValidObjectId(assignedTo) ? await User.findById(assignedTo) : null
      if (!agent) {
        res.status(400)
        throw new Error('Agent not found')
      }
      agentName = agent.name
    }
    log('assigned', undefined, agentName)
    ticket.assignedTo = assignedTo || null
    if (assignedTo && ticket.status === 'new') ticket.status = 'open'
  }

  await ticket.save({ validateModifiedOnly: true })
  const updated = await withPeople(Ticket.findById(ticket._id))
  if (updated.assignedTo && String(updated.assignedTo._id) !== before.assignedTo) notify.ticketAssigned(updated, { actor: req.user })
  if (updated.status === 'closed' && before.status !== 'closed') notify.ticketClosed(updated, req.user)
  res.status(200).json(updated)
})

module.exports = { getTickets, getTicket, createTicket, deleteTicket, updateTicket, getSimilar, markSelfSolved }
