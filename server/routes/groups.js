const express = require('express')
const mongoose = require('mongoose')
const Group = require('../models/Group')
const Expense = require('../models/Expense')
const auth = require('../middleware/auth')

const router = express.Router()

// every route in this file needs a valid token
router.use(auth)

const MIN_MEMBERS = 2
const MAX_MEMBERS = 6

// Finds a group that belongs to the logged-in user.
// Someone else's group (or a bad id) gives 404, so its existence is never revealed.
async function findOwnGroup(req, res) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ error: 'Group not found' })
    return null
  }
  const group = await Group.findOne({ _id: id, owner: req.user.id })
  if (!group) {
    res.status(404).json({ error: 'Group not found' })
    return null
  }
  return group
}

// ---------------- groups ----------------

// GET /api/groups  -> only my groups
router.get('/', async (req, res, next) => {
  try {
    const groups = await Group.find({ owner: req.user.id }).sort({ _id: -1 })
    res.status(200).json(groups)
  } catch (err) {
    next(err)
  }
})

// POST /api/groups  { name, members }
router.post('/', async (req, res, next) => {
  try {
    const { name, members } = req.body
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Group name is required' })
    }
    if (!Array.isArray(members) || members.some((m) => typeof m !== 'string')) {
      return res.status(400).json({ error: 'members must be a list of names' })
    }

    const clean = members.map((m) => m.trim()).filter(Boolean)
    const lower = clean.map((m) => m.toLowerCase())
    if (new Set(lower).size !== lower.length) {
      return res.status(400).json({ error: 'Member names must be different' })
    }
    if (clean.length < MIN_MEMBERS || clean.length > MAX_MEMBERS) {
      return res.status(400).json({
        error: `A group needs ${MIN_MEMBERS} to ${MAX_MEMBERS} members`,
      })
    }

    const group = await Group.create({
      name: name.trim(),
      owner: req.user.id, // always from the token, never from the body
      members: clean,
    })
    res.status(201).json(group)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/groups/:id  -> group and all its expenses
router.delete('/:id', async (req, res, next) => {
  try {
    const group = await findOwnGroup(req, res)
    if (!group) return
    await Expense.deleteMany({ group: group._id })
    await group.deleteOne()
    res.status(200).json({ message: 'Group deleted' })
  } catch (err) {
    next(err)
  }
})

// ---------------- expenses inside a group ----------------

// Returns { error } or { data }. For PUT, missing fields keep their old value.
function validateExpense(body, group, existing = {}) {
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
    typeof amountRaw === 'boolean' ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return { error: 'Amount must be a number greater than 0' }
  }

  if (typeof paidBy !== 'string' || !group.members.includes(paidBy)) {
    return { error: 'paidBy must be a member of this group' }
  }

  if (
    !Array.isArray(sharedByRaw) ||
    sharedByRaw.some((n) => !group.members.includes(n))
  ) {
    return { error: 'sharedBy must only contain members of this group' }
  }

  return {
    data: {
      description: description.trim(),
      amount,
      paidBy,
      sharedBy: [...new Set(sharedByRaw)],
    },
  }
}

const expenseNotFound = (res) =>
  res.status(404).json({ error: 'Expense not found' })

// GET /api/groups/:id/expenses  -> newest first
router.get('/:id/expenses', async (req, res, next) => {
  try {
    const group = await findOwnGroup(req, res)
    if (!group) return
    const expenses = await Expense.find({ group: group._id }).sort({
      date: -1,
      _id: -1,
    })
    res.status(200).json(expenses)
  } catch (err) {
    next(err)
  }
})

// POST /api/groups/:id/expenses
router.post('/:id/expenses', async (req, res, next) => {
  try {
    const group = await findOwnGroup(req, res)
    if (!group) return
    const { error, data } = validateExpense(req.body, group)
    if (error) return res.status(400).json({ error })
    const expense = await Expense.create({ ...data, group: group._id })
    res.status(201).json(expense)
  } catch (err) {
    next(err)
  }
})

// PUT /api/groups/:id/expenses/:expenseId
router.put('/:id/expenses/:expenseId', async (req, res, next) => {
  try {
    const group = await findOwnGroup(req, res)
    if (!group) return
    if (!mongoose.isValidObjectId(req.params.expenseId)) {
      return expenseNotFound(res)
    }
    // the expense must belong to THIS group
    const expense = await Expense.findOne({
      _id: req.params.expenseId,
      group: group._id,
    })
    if (!expense) return expenseNotFound(res)

    const { error, data } = validateExpense(req.body, group, expense)
    if (error) return res.status(400).json({ error })

    Object.assign(expense, data)
    await expense.save()
    res.status(200).json(expense)
  } catch (err) {
    next(err)
  }
})

// DELETE /api/groups/:id/expenses/:expenseId
router.delete('/:id/expenses/:expenseId', async (req, res, next) => {
  try {
    const group = await findOwnGroup(req, res)
    if (!group) return
    if (!mongoose.isValidObjectId(req.params.expenseId)) {
      return expenseNotFound(res)
    }
    const expense = await Expense.findOneAndDelete({
      _id: req.params.expenseId,
      group: group._id,
    })
    if (!expense) return expenseNotFound(res)
    res.status(200).json({ message: 'Expense deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
