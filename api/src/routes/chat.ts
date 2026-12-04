import { Router, type Router as ExpressRouter } from 'express'
import { chatSchema } from '../rules.js'
import { currentUser, requireAuth } from '../middleware/auth.js'
import { streamChat } from '../services/chat.js'

export const chatRouter: ExpressRouter = Router()

chatRouter.post('/', requireAuth, async (req, res) => {
  const input = chatSchema.parse(req.body)
  const user = currentUser(res)
  res.status(200)
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()
  await streamChat(user, input.message, (event) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`)
  })
  res.end()
})
