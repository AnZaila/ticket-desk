import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import type { Role } from '../../shared/rules.js'
import { pool } from '../../db/pool.js'

export type UserRow = RowDataPacket & {
  id: number
  email: string
  name: string
  password_hash: string
  role: Role
}

const userColumns = 'id, email, name, password_hash, role'

export async function findUserRowById(id: number) {
  const [rows] = await pool.query<UserRow[]>(`SELECT ${userColumns} FROM users WHERE id = ?`, [id])
  return rows[0] ?? null
}

export async function findUserRowByEmail(email: string) {
  const [rows] = await pool.query<UserRow[]>(`SELECT ${userColumns} FROM users WHERE email = ?`, [email])
  return rows[0] ?? null
}

export async function insertReporter(email: string, name: string, passwordHash: string) {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'reporter')`,
    [email, name, passwordHash],
  )
  return Number(result.insertId)
}
