const express = require('express')
const mongoose = require('mongoose')
const Person = require('../models/Person')
const Expense = require('../models/Expense')

const router = express.Router()
const MAX_PEOPLE = 6

// GET /api/people  -> list all people
router.get('/', async (req, res, next) => {
  try {
    const people = await Person.find().sort({ _id: 1 })
    res.status(200).json(people)
  } catch (err) {
    next(err)
  }
})

// POST /api/people  -> add a person (reject duplicates)
router.post('/', async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : ''
    if (!name) return res.status(400).json({ error: 'Name is required' })

    const count = await Person.countDocuments()
    if (count >= MAX_PEOPLE) {
      return res
        .status(400)
        .json({ error: `You can add up to ${MAX_PEOPLE} people` })
    }

    // case-insensitive duplicate check
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const existing = await Person.findOne({
      name: new RegExp(`^${escaped}$`, 'i'),
    })
    if (existing) {
      return res.status(400).json({ error: `${name} is already in the group` })
    }

    const person = await Person.create({ name })
    res.status(201).json(person)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/people/:id  -> remove a person and their expenses
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: 'Person not found' })
    }

    const person = await Person.findByIdAndDelete(id)
    if (!person) return res.status(404).json({ error: 'Person not found' })

    // delete expenses they paid, and remove them from other expenses' sharedBy
    const removed = await Expense.deleteMany({ paidBy: person.name })
    await Expense.updateMany(
      { sharedBy: person.name },
      { $pull: { sharedBy: person.name } }
    )

    res.status(200).json({
      message: `${person.name} removed`,
      deletedExpenses: removed.deletedCount,
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router
