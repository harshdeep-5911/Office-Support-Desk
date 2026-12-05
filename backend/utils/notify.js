const { sendMail } = require('./mailer')
const { findAgents } = require('./agents')

// Emails people about changes to a ticket. Every function takes the ticket with
// `user` and `assignedTo` populated, and never throws.
const no = (t) => `#${String(t._id).slice(-6).toUpperCase()}`
const name = (t) => t.title || t.description.slice(0, 60)
const link = (t) => `/ticket/${t._id}`
const first = (u) => u?.name?.split(' ')[0] || 'there'
const same = (a, b) => a && b && String(a._id || a) === String(b._id || b)

const safe = (fn) => (...args) => fn(...args).catch((err) => console.warn(`[notify] ${err.message}`))

const ticketAssigned = safe(async (t, { actor, auto } = {}) => {
  const agent = t.assignedTo
  if (!agent) return
  if (!same(agent, actor))
    await sendMail({
      to: agent.email,
      subject: `${no(t)} assigned to you: ${name(t)}`,
      lines: [
        `Hi ${first(agent)},`,
        `${auto ? 'A new ticket was automatically assigned to you' : 'A ticket was assigned to you'}.`,
        `${name(t)}\nCategory: ${t.product} · Priority: ${t.priority} · Raised by ${t.user?.name}`,
        t.dueAt ? `Deadline: ${new Date(t.dueAt).toLocaleString('en-IN')}` : '',
      ].filter(Boolean),
      link: link(t),
    })
  if (!same(t.user, actor) && !same(t.user, agent))
    await sendMail({
      to: t.user?.email,
      subject: `${no(t)} is with ${agent.name}`,
      lines: [`Hi ${first(t.user)},`, `${agent.name} from support is now handling your ticket "${name(t)}".`],
      link: link(t),
    })
})

const replyAdded = safe(async (t, note, author) => {
  if (note.isStaff) {
    await sendMail({
      to: t.user?.email,
      subject: `New reply on ${no(t)}: ${name(t)}`,
      lines: [`Hi ${first(t.user)},`, `${author.name} from support replied:`, note.text],
      link: link(t),
    })
  } else if (t.assignedTo && !same(t.assignedTo, author)) {
    await sendMail({
      to: t.assignedTo.email,
      subject: `${t.user?.name} replied on ${no(t)}`,
      lines: [`${author.name} added a note to "${name(t)}":`, note.text],
      link: link(t),
    })
  }
})

const ticketClosed = safe(async (t, actor) => {
  if (same(t.user, actor)) return
  await sendMail({
    to: t.user?.email,
    subject: `Resolved: ${no(t)} ${name(t)}`,
    lines: [
      `Hi ${first(t.user)},`,
      `Your ticket "${name(t)}" has been marked as resolved.`,
      t.resolution ? `How it was fixed:\n${t.resolution}` : '',
      'If the problem is still there, open the ticket and reopen it.',
    ].filter(Boolean),
    link: link(t),
  })
})

// Overdue tickets go to every admin, so somebody notices.
const ticketsEscalated = safe(async (tickets) => {
  if (!tickets.length) return
  const admins = await findAgents()
  const list = tickets.map(
    (t) => `${no(t)} ${name(t)} (${t.priority}, ${t.assignedTo ? `with ${t.assignedTo.name}` : 'unassigned'}, due ${new Date(t.dueAt).toLocaleString('en-IN')})`
  )
  await sendMail({
    to: admins.map((a) => a.email),
    subject: `${tickets.length} ticket${tickets.length > 1 ? 's' : ''} missed the SLA deadline`,
    lines: ['These tickets are past their response deadline and still open:', list.join('\n')],
    link: '/tickets?overdue=true',
  })
})

module.exports = { ticketAssigned, replyAdded, ticketClosed, ticketsEscalated }
