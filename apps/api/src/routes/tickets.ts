import { Router } from 'express'
import { createTicketSchema, ticketStatuses, type Priority } from '@ticket-desk/shared'

type Ticket = {
  id: number
  title: string
  body: string
  priority: Priority
  status: 'open'
  createdAt: string
}

const tickets: Ticket[] = []
let nextId = 1

function readPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== 'string' || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) return fallback
  return parsed
}

export const ticketRouter = Router()

ticketRouter.get('/', (req, res) => {
  const status = ticketStatuses.find((item) => item === req.query.status)
  const keyword = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = readPositiveInt(req.query.page, 1)
  const pageSize = Math.min(readPositiveInt(req.query.pageSize, 10), 50)

  const filtered = tickets.filter((ticket) => {
    if (status && ticket.status !== status) return false
    if (keyword && !ticket.title.includes(keyword)) return false
    return true
  })

  const start = (page - 1) * pageSize
  res.json({
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
  })
})

ticketRouter.post('/', (req, res) => {
  const input = createTicketSchema.parse(req.body)
  const ticket: Ticket = {
    id: nextId,
    title: input.title,
    body: input.body,
    priority: input.priority ?? 'medium',
    status: 'open',
    createdAt: new Date().toISOString(),
  }
  nextId += 1
  tickets.unshift(ticket)
  res.status(201).json({ ticket })
})
