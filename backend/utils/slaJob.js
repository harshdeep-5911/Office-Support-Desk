const Ticket = require('../models/ticketModel')
const { pickAgent } = require('./agents')
const notify = require('./notify')

// Finds open tickets that have passed their SLA deadline and escalates each one once:
// it is flagged, logged on the ticket's timeline, given to an agent if nobody has it,
// and every admin gets an email listing them. Returns the escalated tickets.
async function escalateOverdue(now = new Date()) {
  const overdue = await Ticket.find({
    status: { $ne: 'closed' },
    dueAt: { $lt: now },
    escalatedAt: { $exists: false },
  })

  const escalated = []
  for (const ticket of overdue) {
    ticket.escalatedAt = now
    ticket.events.push({ type: 'escalated', at: now, to: ticket.priority })
    let agent = null
    if (!ticket.assignedTo) {
      agent = await pickAgent(ticket.product, { exclude: ticket.user })
      if (agent) {
        ticket.assignedTo = agent._id
        ticket.events.push({ type: 'assigned', from: 'auto', to: agent.name, at: now })
        if (ticket.status === 'new') ticket.status = 'open'
      }
    }
    await ticket.save({ validateModifiedOnly: true })
    await ticket.populate([{ path: 'user', select: 'name email' }, { path: 'assignedTo', select: 'name email' }])
    if (agent) notify.ticketAssigned(ticket, { auto: true })
    escalated.push(ticket)
  }

  if (escalated.length) {
    console.log(`[sla] escalated ${escalated.length} overdue ticket(s)`.yellow)
    await notify.ticketsEscalated(escalated)
  }
  return escalated
}

// Runs the check once at start-up, then every SLA_CHECK_MINUTES (default 60).
function startSlaJob() {
  const minutes = Number(process.env.SLA_CHECK_MINUTES) || 60
  const run = () => escalateOverdue().catch((err) => console.error(`[sla] ${err.message}`.red))
  run()
  const timer = setInterval(run, minutes * 60000)
  timer.unref()
  return timer
}

module.exports = { escalateOverdue, startSlaJob }
