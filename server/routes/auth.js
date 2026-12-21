const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const auth = require('../middleware/auth')

const router = express.Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  })

// never include the password hash in a response
const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
})

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' })
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Enter a valid email address' })
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' })
    }

    const cleanEmail = email.trim().toLowerCase()
    if (await User.findOne({ email: cleanEmail })) {
      return res.status(400).json({ error: 'Email is already registered' })
    }

    const hash = await bcrypt.hash(password, 10)
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hash,
    })

    res.status(201).json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    // two requests racing with the same email hit the unique index
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Email is already registered' })
    }
    next(err)
  }
})

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
    // same message for unknown email and wrong password
    const ok = user && (await bcrypt.compare(password, user.password))
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' })

    res.status(200).json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    next(err)
  }
})

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.status(200).json({ user: req.user })
})

module.exports = router
