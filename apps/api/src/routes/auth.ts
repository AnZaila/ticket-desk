import { Router } from 'express'
import { loginSchema, registerSchema } from '@ticket-desk/shared'
import { currentUser, requireAuth } from '../middleware/auth'
import { loginUser, registerUser } from '../services/auth'

export const authRouter = Router()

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
