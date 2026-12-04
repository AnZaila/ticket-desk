import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import type { PoolConnection } from 'mysql2/promise'
import {
  canTransition,
  type CreateTicketInput,
  type Priority,
  type PublicUser,
  type TicketStatus,
} from '@ticket-desk/shared'
import { pool } from '../db'
import { HttpError } from '../http/errors'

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

function assertCanView(user: PublicUser, ticket: Ticket) {
  if (user.role === 'reporter' && ticket.creatorId !== user.id) {
    throw new HttpError(403, '无权查看这张工单')
  }
}

async function findTicket(conn: PoolConnection | typeof pool, id: number) {
  const [rows] = await conn.query<TicketRow[]>(`${ticketSelect} WHERE t.id = ?`, [id])
  return rows[0] ? mapTicket(rows[0]) : null
}

export async function listTickets(
  user: PublicUser,
  query: { status?: TicketStatus; q?: string; page: number; pageSize: number },
) {
  const creatorId = user.role === 'reporter' ? user.id : null
  const like = likeTerm(query.q)
  const filters = [creatorId, creatorId, query.status ?? null, query.status ?? null, like, like]
  const where = `WHERE (? IS NULL OR t.creator_id = ?)
       AND (? IS NULL OR t.status = ?)
       AND (? IS NULL OR t.title LIKE ?)`
  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM tickets t ${where}`,
    filters,
  )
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

export async function createTicket(user: PublicUser, input: CreateTicketInput) {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO tickets (title, body, priority, creator_id) VALUES (?, ?, ?, ?)',
    [input.title, input.body, input.priority ?? 'medium', user.id],
  )
  const ticket = await findTicket(pool, Number(result.insertId))
  if (!ticket) throw new HttpError(500, '工单创建后没有找到')
  return ticket
}

export async function getTicket(user: PublicUser, id: number) {
  const ticket = await findTicket(pool, id)
  if (!ticket) throw new HttpError(404, '工单不存在')
  assertCanView(user, ticket)
  return ticket
}

export async function transitionTicket(user: PublicUser, id: number, to: TicketStatus) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const current = await findTicket(conn, id)
    if (!current) throw new HttpError(404, '工单不存在')
    assertCanView(user, current)
    if (!canTransition(user.role, current.status, to)) {
      throw new HttpError(409, '不能这样变更状态')
    }
    const [result] = await conn.query<ResultSetHeader>(
      'UPDATE tickets SET status = ? WHERE id = ? AND status = ?',
      [to, id, current.status],
    )
    if (result.affectedRows !== 1) {
      throw new HttpError(409, '状态已经变过了')
    }
    await conn.query(
      `INSERT INTO ticket_events (ticket_id, actor_id, from_status, to_status)
       VALUES (?, ?, ?, ?)`,
      [id, user.id, current.status, to],
    )
    await conn.commit()
  } catch (error) {
    await conn.rollback()
    throw error
  } finally {
    conn.release()
  }
  return getTicket(user, id)
}

export async function listEvents(user: PublicUser, id: number) {
  await getTicket(user, id)
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT e.id, e.ticket_id, e.actor_id, u.name AS actor_name,
            e.from_status, e.to_status, e.created_at
     FROM ticket_events e
     JOIN users u ON u.id = e.actor_id
     WHERE e.ticket_id = ?
     ORDER BY e.id ASC`,
    [id],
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
