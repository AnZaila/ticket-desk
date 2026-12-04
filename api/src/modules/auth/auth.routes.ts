import { Router, type Router as ExpressRouter } from 'express'
import { loginSchema, registerSchema } from '../../shared/rules.js'
import { currentUser, requireAuth } from './require-auth.js'
import { loginUser, registerUser } from './auth.service.js'

export const authRouter: ExpressRouter = Router()

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body)
  const user = await registerUser(input)
  res.status(201).json({ user })
})

authRouter.post('/login', async (req, res) => {
  const input = loginSchema.parse(req.body)
  const session = await loginUser(input)
  res.json(session)
})

authRouter.get('/me', requireAuth, (_req, res) => {
  res.json({ user: currentUser(res) })
})
