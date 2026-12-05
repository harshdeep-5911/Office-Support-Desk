const asyncHandler = require('express-async-handler')
const Ticket = require('../models/ticketModel')
const Grievance = require('../models/Grievance')
const Help = require('../models/Help')
const SelfSolved = require('../models/selfSolvedModel')

const DAY = 86400000
const hours = (ms) => (ms == null ? null : Math.round((ms / 3600000) * 10) / 10)
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

// @desc    Numbers for the dashboard. Admins get the whole desk, others their own tickets.
// @route   GET /api/stats
// @access  Private
const getStats = asyncHandler(async (req, res) => {
  const admin = req.user.isAdmin
  const scope = admin ? {} : { user: req.user._id }
  const now = new Date()

  const tickets = await Ticket.find(scope)
    .select('status priority product createdAt resolvedAt firstResponseAt dueAt assignedTo escalatedAt')
    .lean()

  const open = tickets.filter((t) => t.status !== 'closed')
  const closed = tickets.filter((t) => t.status === 'closed')
  const overdue = open.filter((t) => t.dueAt && new Date(t.dueAt) < now)
  const resolutionTimes = closed.filter((t) => t.resolvedAt).map((t) => new Date(t.resolvedAt) - new Date(t.createdAt))
  const responseTimes = tickets
    .filter((t) => t.firstResponseAt)
    .map((t) => new Date(t.firstResponseAt) - new Date(t.createdAt))
  const closedOnTime = closed.filter((t) => t.resolvedAt && t.dueAt && new Date(t.resolvedAt) <= new Date(t.dueAt))
  const withSla = closed.filter((t) => t.resolvedAt && t.dueAt)

  // Created vs closed per day, last 14 days
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13)
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY)
    return { date: d.toISOString().slice(0, 10), created: 0, closed: 0 }
  })
  const dayIndex = (date) => Math.floor((new Date(date) - start) / DAY)
  tickets.forEach((t) => {
    const i = dayIndex(t.createdAt)
    if (i >= 0 && i < 14) days[i].created++
    if (t.resolvedAt) {
      const j = dayIndex(t.resolvedAt)
      if (j >= 0 && j < 14) days[j].closed++
    }
  })

  const countBy = (list, key) =>
    Object.entries(list.reduce((acc, t) => ({ ...acc, [t[key]]: (acc[t[key]] || 0) + 1 }), {}))
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

  const result = {
    scope: admin ? 'all' : 'mine',
    totals: {
      total: tickets.length,
      open: open.length,
      new: tickets.filter((t) => t.status === 'new').length,
      closed: closed.length,
      overdue: overdue.length,
      escalated: open.filter((t) => t.escalatedAt).length,
      unassigned: admin ? open.filter((t) => !t.assignedTo).length : undefined,
    },
    avgResolutionHours: hours(avg(resolutionTimes)),
    avgFirstResponseHours: hours(avg(responseTimes)),
    slaMetPercent: withSla.length ? Math.round((closedOnTime.length / withSla.length) * 100) : null,
    perDay: days,
    byCategory: countBy(tickets, 'product'),
    byPriority: ['urgent', 'high', 'medium', 'low'].map((p) => ({
      name: p,
      value: open.filter((t) => (t.priority || 'medium') === p).length,
    })),
  }

  if (admin) {
    const [grievances, messages, selfSolved] = await Promise.all([
      Grievance.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }]),
      Help.countDocuments({ createdAt: { $gte: new Date(now - 7 * DAY) } }),
      SelfSolved.countDocuments({ createdAt: { $gte: new Date(now - 30 * DAY) } }),
    ])
    result.selfSolved30d = selfSolved
    result.grievancesByStatus = ['New', 'In Progress', 'Closed'].map((s) => ({
      name: s,
      value: grievances.find((g) => g._id === s)?.value || 0,
    }))
    result.messagesThisWeek = messages
  }
  res.json(result)
})

module.exports = { getStats }
