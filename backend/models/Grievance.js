const mongoose = require('mongoose')

const GRIEVANCE_STATUSES = ['New', 'In Progress', 'Closed']

const grievanceSchema = new mongoose.Schema(
  {
    // who raised it (older grievances, submitted before login was required, have none)
    // Not set for anonymous grievances.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    anonymous: { type: Boolean, default: false },
    // Anonymous grievances store a keyed hash of the sender's id instead of the id itself, so the
    // sender can still track it but nobody reading the database can tell who sent it.
    // Never sent to the browser.
    reporterKey: { type: String, select: false, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, default: 'New', enum: GRIEVANCE_STATUSES },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Grievance', grievanceSchema)
module.exports.GRIEVANCE_STATUSES = GRIEVANCE_STATUSES
