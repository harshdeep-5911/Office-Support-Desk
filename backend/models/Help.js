const mongoose = require('mongoose')

// A message sent from the "Contact us" form.
const helpSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 80 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Help', helpSchema)
