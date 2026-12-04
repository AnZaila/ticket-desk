import { Router, type Router as ExpressRouter } from 'express'
import { createTicketSchema, ticketStatuses, transitionSchema } from '../../shared/rules.js'
import { HttpError } from '../../common/http-error.js'
import { currentUser, requireAuth } from '../auth/require-auth.js'
import { createTicket, getTicket, listEvents, listTickets, transitionTicket } from './ticket.service.js'

function readId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, '工单编号不正确')
  return id
}

function readPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== 'string' || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) return fallback
  return parsed
}

export const ticketRouter: ExpressRouter = Router()

ticketRouter.use(requireAuth)

ticketRouter.get('/', async (req, res) => {
  const status = ticketStatuses.find((item) => item === req.query.status)
  const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = readPositiveInt(req.query.page, 1)
  const pageSize = Math.min(readPositiveInt(req.query.pageSize, 10), 50)
  const result = await listTickets(currentUser(res), {
    page,
    pageSize,
    ...(status ? { status } : {}),
    ...(keyword ? { q: keyword } : {}),
  })
  res.json(result)
})

ticketRouter.post('/', async (req, res) => {
  const input = createTicketSchema.parse(req.body)
  const ticket = await createTicket(currentUser(res), input)
  res.status(201).json({ ticket })
})

ticketRouter.get('/:id', async (req, res) => {
  const ticket = await getTicket(currentUser(res), readId(req.params.id))
  res.json({ ticket })
})

ticketRouter.get('/:id/events', async (req, res) => {
  const events = await listEvents(currentUser(res), readId(req.params.id))
  res.json({ events })
})

ticketRouter.post('/:id/transition', async (req, res) => {
  const input = transitionSchema.parse(req.body)
  const ticket = await transitionTicket(currentUser(res), readId(req.params.id), input.to)
  res.json({ ticket })
})
