const express = require('express')
const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const Person = require('../models/Person')

const router = express.Router()

// Validates the body. Returns { error } or { data } (cleaned values).
// For PUT, missing fields keep their old value via `existing`.
async function validate(body, existing = {}) {
  const description =
    body.description !== undefined ? body.description : existing.description
  const amountRaw = body.amount !== undefined ? body.amount : existing.amount
  const paidBy = body.paidBy !== undefined ? body.paidBy : existing.paidBy
  const sharedByRaw =
    body.sharedBy !== undefined ? body.sharedBy : existing.sharedBy || []

  if (typeof description !== 'string' || !description.trim()) {
    return { error: 'Description is required' }
  }

  const amount = Number(amountRaw)
  if (
    amountRaw === '' ||
    amountRaw === null ||
    amountRaw === undefined ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return { error: 'Amount must be a number greater than 0' }
  }

  if (typeof paidBy !== 'string' || !paidBy.trim()) {
    return { error: 'paidBy is required' }
  }
  const payer = await Person.findOne({ name: paidBy.trim() })
  if (!payer) return { error: `Unknown person: ${paidBy}` }

  if (!Array.isArray(sharedByRaw)) {
    return { error: 'sharedBy must be a list of names' }
  }
  const people = await Person.find()
  const known = new Set(people.map((p) => p.name))
  const unknown = sharedByRaw.find((n) => !known.has(n))
  if (unknown !== undefined) return { error: `Unknown person: ${unknown}` }

  return {
    data: {
      description: description.trim(),
      amount,
      paidBy: payer.name,
      sharedBy: [...new Set(sharedByRaw)],
    },
  }
}

const badId = (res) => res.status(404).json({ error: 'Expense not found' })

// GET /api/expenses  -> newest first
router.get('/', async (req, res, next) => {
  try {
    const expenses = await Expense.find().sort({ date: -1, _id: -1 })
    res.status(200).json(expenses)
  } catch (err) {
    next(err)
  }
})

// POST /api/expenses
router.post('/', async (req, res, next) => {
  try {
    const { error, data } = await validate(req.body)
    if (error) return res.status(400).json({ error })
    const expense = await Expense.create(data)
    res.status(201).json(expense)
  } catch (err) {
    next(err)
  }
})

// PUT /api/expenses/:id
router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res)
    const existing = await Expense.findById(req.params.id)
    if (!existing) return badId(res)

    const { error, data } = await validate(req.body, existing)
    if (error) return res.status(400).json({ error })

    Object.assign(existing, data)
    await existing.save()
    res.status(200).json(existing)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/expenses/:id
router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badId(res)
    const expense = await Expense.findByIdAndDelete(req.params.id)
    if (!expense) return badId(res)
    res.status(200).json({ message: 'Expense deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
