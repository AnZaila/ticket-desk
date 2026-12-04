import express from 'express'
import { errorHandler } from './middleware/error'
import { ticketRouter } from './routes/tickets'

const app = express()
const port = Number(process.env.PORT ?? 3000)

app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api/tickets', ticketRouter)
app.use(errorHandler)

app.listen(port, () => {
  console.log(`http://localhost:${port}/api/health`)
})
