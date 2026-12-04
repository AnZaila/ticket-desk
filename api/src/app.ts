import express, { type Express } from 'express'
import { errorHandler } from './common/error-handler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { chatRouter } from './modules/chat/chat.routes.js'
import { ticketRouter } from './modules/ticket/ticket.routes.js'

export function createApp(): Express {
  const app = express()

  app.use(express.json())
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })
  app.use('/api/auth', authRouter)
  app.use('/api/tickets', ticketRouter)
  app.use('/api/chat', chatRouter)
  app.use((_req, res) => {
    res.status(404).json({ message: '接口不存在' })
  })
  app.use(errorHandler)

  return app
}
