const User = require('../models/userModel')
const Ticket = require('../models/ticketModel')

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

// Support agents are admins: isAdmin in the database, or listed in ADMIN_EMAILS.
const findAgents = () =>
  User.find({ $or: [{ isAdmin: true }, { email: { $in: adminEmails() } }] })
    .select('name email categories')
    .sort({ name: 1 })
    .lean()

// Open tickets and tickets assigned in the last day, per agent.
async function workload(agentIds) {
  const since = new Date(Date.now() - 86400000)
  const rows = await Ticket.aggregate([
    { $match: { assignedTo: { $in: agentIds } } },
    {
      $group: {
        _id: '$assignedTo',
        open: { $sum: { $cond: [{ $ne: ['$status', 'closed'] }, 1, 0] } },
        recent: { $sum: { $cond: [{ $gte: ['$createdAt', since] }, 1, 0] } },
      },
    },
  ])
  return new Map(rows.map((r) => [String(r._id), r]))
}

// Picks who should get a new ticket: among agents who specialise in this category (or, if there
// are none, agents with no specialism, or else anyone), the one with the fewest open tickets.
// Ties go to whoever got fewer tickets in the last day, so work is shared out evenly.
async function pickAgent(category, { exclude } = {}) {
  const agents = (await findAgents()).filter((a) => String(a._id) !== String(exclude || ''))
  if (!agents.length) return null
  const specialists = agents.filter((a) => a.categories?.includes(category))
  const generalists = agents.filter((a) => !a.categories?.length)
  const pool = specialists.length ? specialists : generalists.length ? generalists : agents

  const load = await workload(pool.map((a) => a._id))
  const score = (a) => load.get(String(a._id)) || { open: 0, recent: 0 }
  pool.sort((a, b) => score(a).open - score(b).open || score(a).recent - score(b).recent || a.name.localeCompare(b.name))
  return pool[0]
}

module.exports = { findAgents, pickAgent, workload, adminEmails }
