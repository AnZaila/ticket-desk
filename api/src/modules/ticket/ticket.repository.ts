import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import type { Pool, PoolConnection } from 'mysql2/promise'
import type { CreateTicketInput, Priority, TicketStatus } from '../../shared/rules.js'
import { pool } from '../../db/pool.js'

type Executor = Pool | PoolConnection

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

type TicketRow = RowDataPacket & {
  id: number
  title: string
  body: string
  priority: Priority
  status: TicketStatus
  creator_id: number
  creator_name: string
  created_at: string
  updated_at: string
}

const ticketSelect = `SELECT t.id, t.title, t.body, t.status, t.priority, t.creator_id,
  u.name AS creator_name, t.created_at, t.updated_at
  FROM tickets t
  JOIN users u ON u.id = t.creator_id`

function mapTicket(row: TicketRow): Ticket {
  return {
    id: Number(row.id),
    title: row.title,
    body: row.body,
    priority: row.priority,
    status: row.status,
    creatorId: Number(row.creator_id),
    creatorName: row.creator_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function likeTerm(keyword: string | undefined) {
  if (!keyword) return null
  return `%${keyword.replace(/[%_]/g, '')}%`
}

export async function findTicketById(id: number, executor: Executor = pool) {
  const [rows] = await executor.query<TicketRow[]>(`${ticketSelect} WHERE t.id = ?`, [id])
  return rows[0] ? mapTicket(rows[0]) : null
}

export async function queryTickets(query: {
  creatorId: number | null
  status?: TicketStatus
  q?: string
  page: number
  pageSize: number
}) {
  const like = likeTerm(query.q)
  const filters = [query.creatorId, query.creatorId, query.status ?? null, query.status ?? null, like, like]
  const where = `WHERE (? IS NULL OR t.creator_id = ?)
       AND (? IS NULL OR t.status = ?)
       AND (? IS NULL OR t.title LIKE ?)`
  const [countRows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM tickets t ${where}`, filters)
  const [rows] = await pool.query<TicketRow[]>(
    `${ticketSelect} ${where} ORDER BY t.id DESC LIMIT ? OFFSET ?`,
    [...filters, query.pageSize, (query.page - 1) * query.pageSize],
  )
  return {
    items: rows.map(mapTicket),
    total: Number(countRows[0]?.total ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}

export async function insertTicket(creatorId: number, input: CreateTicketInput) {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO tickets (title, body, priority, creator_id) VALUES (?, ?, ?, ?)',
    [input.title, input.body, input.priority ?? 'medium', creatorId],
  )
  return Number(result.insertId)
}

export async function updateTicketStatus(conn: PoolConnection, id: number, from: TicketStatus, to: TicketStatus) {
  const [result] = await conn.query<ResultSetHeader>(
    'UPDATE tickets SET status = ? WHERE id = ? AND status = ?',
    [to, id, from],
  )
  return result.affectedRows
}

export async function insertTicketEvent(
  conn: PoolConnection,
  event: { ticketId: number; actorId: number; from: TicketStatus; to: TicketStatus },
) {
  await conn.query(
    `INSERT INTO ticket_events (ticket_id, actor_id, from_status, to_status)
     VALUES (?, ?, ?, ?)`,
    [event.ticketId, event.actorId, event.from, event.to],
  )
}

export async function queryEvents(ticketId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT e.id, e.ticket_id, e.actor_id, u.name AS actor_name,
            e.from_status, e.to_status, e.created_at
     FROM ticket_events e
     JOIN users u ON u.id = e.actor_id
     WHERE e.ticket_id = ?
     ORDER BY e.id ASC`,
    [ticketId],
  )
  return rows.map((row) => ({
    id: Number(row.id),
    ticketId: Number(row.ticket_id),
    actorId: Number(row.actor_id),
    actorName: String(row.actor_name),
    fromStatus: row.from_status as TicketStatus,
    toStatus: row.to_status as TicketStatus,
    createdAt: String(row.created_at),
  }))
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (error) {
    await conn.rollback()
    throw error
  } finally {
    conn.release()
  }
}
