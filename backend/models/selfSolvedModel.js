const mongoose = require('mongoose')

// Someone was about to raise a ticket, saw how a similar one was fixed, and fixed it themselves.
// Each record is a ticket that never had to be raised.
const selfSolvedSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true }, // the past ticket that helped
    category: String,
  },
  { timestamps: true }
)

module.exports = mongoose.model('SelfSolved', selfSolvedSchema)
