const jwt = require('jsonwebtoken')
const User = require('../models/User')

// Reads "Authorization: Bearer <token>", verifies it and sets req.user.
// Returns 401 if the token is missing, invalid, expired or the user is gone.
module.exports = async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const [scheme, token] = header.split(' ')
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ error: 'Login required' })
    }

    let payload
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }

    const user = await User.findById(payload.id).select('-password')
    if (!user) return res.status(401).json({ error: 'User no longer exists' })

    req.user = { id: user._id.toString(), name: user.name, email: user.email }
    next()
  } catch (err) {
    next(err)
  }
}
