import { Router, type Router as ExpressRouter } from 'express'
import { chatSchema } from '../../shared/rules.js'
import { currentUser, requireAuth } from '../auth/require-auth.js'
import { streamChat } from './chat.service.js'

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
