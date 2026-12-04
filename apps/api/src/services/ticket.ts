import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import type { CreateTicketInput, Priority, TicketStatus } from '@ticket-desk/shared'
import { pool } from '../db'

export type Ticket = {
  id: number
  title: string
  body: string
  priority: Priority
  status: TicketStatus
  createdAt: string
  updatedAt: string
}

type TicketRow = RowDataPacket & {
  id: number
  title: string
  body: string
  priority: Priority
  status: TicketStatus
  created_at: string
  updated_at: string
}

function mapTicket(row: TicketRow): Ticket {
  return {
    id: Number(row.id),
    title: row.title,
    body: row.body,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function likeTerm(keyword: string | undefined) {
  if (!keyword) return null
  return `%${keyword.replace(/[%_]/g, '')}%`
}

export async function listTickets(query: {
  status?: TicketStatus
  q?: string
  page: number
  pageSize: number
}) {
  const like = likeTerm(query.q)
  const filters = [query.status ?? null, query.status ?? null, like, like]
  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM tickets
     WHERE (? IS NULL OR status = ?)
       AND (? IS NULL OR title LIKE ?)`,
    filters,
  )
  const [rows] = await pool.query<TicketRow[]>(
    `SELECT id, title, body, status, priority, created_at, updated_at
     FROM tickets
     WHERE (? IS NULL OR status = ?)
       AND (? IS NULL OR title LIKE ?)
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...filters, query.pageSize, (query.page - 1) * query.pageSize],
  )

  return {
    items: rows.map(mapTicket),
    total: Number(countRows[0]?.total ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}

export async function createTicket(input: CreateTicketInput) {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO tickets (title, body, priority) VALUES (?, ?, ?)',
    [input.title, input.body, input.priority ?? 'medium'],
  )
  const [rows] = await pool.query<TicketRow[]>(
    `SELECT id, title, body, status, priority, created_at, updated_at
     FROM tickets
     WHERE id = ?`,
    [result.insertId],
  )
  return mapTicket(rows[0])
}
