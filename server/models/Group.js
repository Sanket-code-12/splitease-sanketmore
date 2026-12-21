const mongoose = require('mongoose')

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // names of the friends in the group (2 to 6), validated in the route
  members: { type: [String], required: true },
  createdAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model('Group', groupSchema)
