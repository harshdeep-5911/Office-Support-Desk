const mongoose = require('mongoose')

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
    },
    isAdmin: {
      type: Boolean,
      required: true,
      default: false,
    },
    // Support agents only: ticket categories they specialise in. Empty means "any category".
    categories: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
)

module.exports = mongoose.model('User', userSchema)
