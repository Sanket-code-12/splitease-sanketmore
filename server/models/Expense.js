const mongoose = require('mongoose')

const expenseSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true,
    index: true,
  },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  paidBy: { type: String, required: true, trim: true },
  // Optional. Empty array = shared by every member of the group.
  sharedBy: { type: [String], default: [] },
  date: { type: Date, default: Date.now },
})

module.exports = mongoose.model('Expense', expenseSchema)
