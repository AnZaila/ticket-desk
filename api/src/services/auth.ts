import bcrypt from 'bcryptjs'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import jwt from 'jsonwebtoken'
import type { LoginInput, PublicUser, RegisterInput, Role } from '../rules.js'
import { pool } from '../db.js'
import { env } from '../env.js'
import { HttpError } from '../http/errors.js'

type UserRow = RowDataPacket & {
  id: number
  email: string
  name: string
  password_hash: string
  role: Role
}

function toPublic(row: UserRow): PublicUser {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    role: row.role,
  }
}

function isDuplicate(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY'
}

export async function findUserById(id: number) {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, email, name, password_hash, role FROM users WHERE id = ?',
    [id],
  )
  return rows[0] ? toPublic(rows[0]) : null
}

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 10)
  try {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'reporter')`,
      [input.email, input.name, passwordHash],
    )
    return findUserById(Number(result.insertId))
  } catch (error) {
    if (isDuplicate(error)) {
      throw new HttpError(409, '邮箱已注册')
    }
    throw error
  }
}

export async function loginUser(input: LoginInput) {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, email, name, password_hash, role FROM users WHERE email = ?',
    [input.email],
  )
  const row = rows[0]
  if (!row || !(await bcrypt.compare(input.password, row.password_hash))) {
    throw new HttpError(401, '邮箱或密码不正确')
  }

  const user = toPublic(row)
  const token = jwt.sign({ sub: String(user.id) }, env.jwtSecret, { expiresIn: 60 * 60 * 24 * 7 })
  return { token, user }
}
