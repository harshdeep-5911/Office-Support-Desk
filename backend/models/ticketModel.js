const mongoose = require('mongoose')

const TICKET_CATEGORIES = [
  'Computer & Laptop',
  'Network & Wi-Fi',
  'Software & Access',
  'Printer & Equipment',
  'Facilities',
  'HR & Payroll',
  'Other',
]
const PRIORITIES = ['low', 'medium', 'high', 'urgent']
const STATUSES = ['new', 'open', 'closed']

// How long support has to resolve a ticket, by priority (the SLA).
const SLA_HOURS = { urgent: 4, high: 8, medium: 24, low: 72 }

// One line in a ticket's activity timeline.
const eventSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['created', 'status', 'priority', 'assigned', 'note', 'escalated'], required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    from: String,
    to: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
)

const ticketSchema = mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    // Short summary. Tickets from older versions have none; the UI falls back to the description.
    title: { type: String, trim: true, maxlength: 120, default: '' },
    // The ticket category. Called "product" for compatibility with older data; the last four
    // values are from an older version of the app and are kept so existing tickets still load.
    product: {
      type: String,
      required: [true, 'Please select a category'],
      enum: [...TICKET_CATEGORIES, 'iPhone', 'Macbook Pro', 'iMac', 'iPad'],
    },
    description: {
      type: String,
      required: [true, 'Please enter a description of the issue'],
      trim: true,
      maxlength: 2000,
    },
    status: { type: String, required: true, enum: STATUSES, default: 'new' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    dueAt: Date, // SLA deadline
    firstResponseAt: Date, // first staff reply
    resolvedAt: Date, // when it was closed
    // How support fixed it. Shown to people raising a similar ticket later, so keep it general.
    resolution: { type: String, trim: true, maxlength: 1000, default: '' },
    escalatedAt: Date, // set by the SLA job when the deadline passed while still open
    aiAssisted: { type: Boolean, default: false }, // triage suggestion was used
    events: { type: [eventSchema], default: [] },
  },
  { timestamps: true }
)

ticketSchema.index({ title: 'text', description: 'text', resolution: 'text' }, { weights: { title: 3, description: 1, resolution: 1 }, name: 'ticket_text' })
ticketSchema.index({ status: 1, dueAt: 1, escalatedAt: 1 })
ticketSchema.index({ assignedTo: 1, status: 1 })
ticketSchema.index({ status: 1, createdAt: -1 })

const dueDateFor = (priority, from = new Date()) =>
  new Date(new Date(from).getTime() + (SLA_HOURS[priority] || SLA_HOURS.medium) * 3600 * 1000)

module.exports = mongoose.model('Ticket', ticketSchema)
module.exports.TICKET_CATEGORIES = TICKET_CATEGORIES
module.exports.PRIORITIES = PRIORITIES
module.exports.STATUSES = STATUSES
module.exports.SLA_HOURS = SLA_HOURS
module.exports.dueDateFor = dueDateFor
