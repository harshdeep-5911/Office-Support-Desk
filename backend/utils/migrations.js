const Ticket = require('../models/ticketModel')
const { dueDateFor } = require('../models/ticketModel')

// One-time fixes for older data. Safe to run on every start.
async function runMigrations() {
  // Tickets created before priorities and SLAs existed
  const old = await Ticket.find({ dueAt: { $exists: false } }).select('createdAt updatedAt status priority')
  for (const t of old) {
    const update = { priority: t.priority || 'medium', dueAt: dueDateFor(t.priority || 'medium', t.createdAt) }
    if (t.status === 'closed') update.resolvedAt = t.updatedAt
    await Ticket.updateOne({ _id: t._id }, { $set: update }, { timestamps: false })
  }
  if (old.length) console.log(`[migrations] added priority and SLA to ${old.length} older ticket(s)`.yellow)

  // MongoDB allows one text index per collection. Replace the old title+description one with the
  // current definition (which also searches resolutions).
  const indexes = await Ticket.collection.indexes().catch(() => [])
  const stale = indexes.filter((i) => i.key?._fts === 'text' && i.name !== 'ticket_text')
  for (const i of stale) await Ticket.collection.dropIndex(i.name)
  if (stale.length) {
    await Ticket.syncIndexes()
    console.log('[migrations] rebuilt the ticket search index'.yellow)
  }
}

module.exports = { runMigrations }
