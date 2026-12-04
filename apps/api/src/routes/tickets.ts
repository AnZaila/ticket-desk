import { Router } from 'express'
import { createTicketSchema, ticketStatuses } from '@ticket-desk/shared'
import { createTicket, listTickets } from '../services/ticket'

function readPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== 'string' || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) return fallback
  return parsed
}

export const ticketRouter = Router()

ticketRouter.get('/', async (req, res) => {
  const status = ticketStatuses.find((item) => item === req.query.status)
  const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = readPositiveInt(req.query.page, 1)
  const pageSize = Math.min(readPositiveInt(req.query.pageSize, 10), 50)
  const result = await listTickets({
    status,
    q: keyword || undefined,
    page,
    pageSize,
  })
  res.json(result)
})

ticketRouter.post('/', async (req, res) => {
  const input = createTicketSchema.parse(req.body)
  const ticket = await createTicket(input)
  res.status(201).json({ ticket })
})
