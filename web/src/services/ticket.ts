import type { Priority, TicketStatus } from '../domain/rules.ts'
import { client } from './http.ts'

export type Ticket = {
  id: number
  title: string
  body: string
  priority: Priority
  status: TicketStatus
  creatorId: number
  creatorName: string
  createdAt: string
  updatedAt: string
}

export type TicketEvent = {
  id: number
  ticketId: number
  actorId: number
  actorName: string
  fromStatus: TicketStatus
  toStatus: TicketStatus
  createdAt: string
}

export type TicketList = {
  items: Ticket[]
  total: number
  page: number
  pageSize: number
}

export async function fetchTickets(params: {
  page: number
  pageSize: number
  status?: TicketStatus
  q?: string
}) {
  const { data } = await client.get<TicketList>('/tickets', { params })
  return data
}

export async function createTicket(input: { title: string; body: string; priority?: 'low' | 'medium' | 'high' }) {
  await client.post('/tickets', input)
}

export async function fetchTicket(id: string) {
  const { data } = await client.get<{ ticket: Ticket }>(`/tickets/${id}`)
  return data.ticket
}

export async function fetchEvents(id: string) {
  const { data } = await client.get<{ events: TicketEvent[] }>(`/tickets/${id}/events`)
  return data.events
}

export async function transitionTicket(id: string, to: TicketStatus) {
  await client.post(`/tickets/${id}/transition`, { to })
}
