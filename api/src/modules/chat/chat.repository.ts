import type { RowDataPacket } from 'mysql2'
import { pool } from '../../db/pool.js'
import type { TicketStatus } from '../../shared/rules.js'

export async function searchOwnTickets(userId: number, status?: TicketStatus) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, title, status
     FROM tickets
     WHERE creator_id = ?
       AND (? IS NULL OR status = ?)
     ORDER BY id DESC
     LIMIT 20`,
    [userId, status ?? null, status ?? null],
  )
  return rows.map((row) => ({
    id: Number(row.id),
    title: String(row.title),
    status: row.status as TicketStatus,
  }))
}
