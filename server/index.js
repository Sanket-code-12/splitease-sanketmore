const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require('dotenv').config()
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')

const authRoutes = require('./routes/auth')
const groupRoutes = require('./routes/groups')

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => res.json({ status: 'SplitEasy API running' }))
app.use('/api/auth', authRoutes)
app.use('/api/groups', groupRoutes)

// Unknown route
app.use((req, res) => res.status(404).json({ error: 'Route not found' }))

// Catch-all error handler so bad input never crashes the server
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' })
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

const PORT = process.env.PORT || 5000

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Create server/.env (see .env.example).`)
    process.exit(1)
  }
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB')
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message)
    process.exit(1)
  })
