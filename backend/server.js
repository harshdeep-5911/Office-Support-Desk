const path = require('path')
const fs = require('fs')
// Load backend/.env no matter which folder the server is started from
// (npm run dev runs from the project root). Falls back to a root .env.
const backendEnv = path.join(__dirname, '.env')
require('dotenv').config({ path: fs.existsSync(backendEnv) ? backendEnv : path.join(__dirname, '../.env') })
const express = require('express')
require('colors')
const { errorHandler } = require('./middleware/errorMiddleware')
const connectDB = require('./config/db')

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET. Add them to backend/.env (see backend/.env.example).'.red)
  process.exit(1)
}

const PORT = process.env.PORT || 5001
connectDB().then(async () => {
  await require('./utils/migrations')
    .runMigrations()
    .catch((err) => console.error(`[migrations] ${err.message}`.red))
  require('./utils/slaJob').startSlaJob()
})

const app = express()

app.use(express.json({ limit: '100kb' }))
app.use(express.urlencoded({ extended: false }))

app.use('/api/users', require('./routes/userRoutes'))
app.use('/api/tickets', require('./routes/ticketRoutes'))
app.use('/api/contact', require('./routes/helpRoutes'))
app.use('/api/grievances', require('./routes/grievanceRoutes'))
app.use('/api/stats', require('./routes/statsRoutes'))
app.use('/api/ai', require('./routes/aiRoutes'))

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')))
  app.get('*', (_, res) => res.sendFile(path.join(__dirname, '../frontend/build/index.html')))
} else {
  app.get('/', (_, res) => res.status(200).json({ message: 'Office Support Desk API' }))
}

app.use(errorHandler)

app.listen(PORT, () => console.log(`Server started on port ${PORT}`))
