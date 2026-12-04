import express from 'express'
import { env } from './env.js'
import { errorHandler } from './middleware/error.js'
import { authRouter } from './routes/auth.js'
import { chatRouter } from './routes/chat.js'
import { ticketRouter } from './routes/tickets.js'

const app = express()

app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api/auth', authRouter)
app.use('/api/tickets', ticketRouter)
app.use('/api/chat', chatRouter)
app.use(errorHandler)

app.listen(env.port, () => {
  console.log(`http://localhost:${env.port}/api/health`)
})
