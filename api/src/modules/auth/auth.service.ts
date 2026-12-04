import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { LoginInput, PublicUser, RegisterInput } from '../../shared/rules.js'
import { env } from '../../config/env.js'
import { HttpError } from '../../common/http-error.js'
import { findUserRowByEmail, findUserRowById, insertReporter, type UserRow } from './auth.repository.js'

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
  const row = await findUserRowById(id)
  return row ? toPublic(row) : null
}

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 10)
  try {
    const id = await insertReporter(input.email, input.name, passwordHash)
    return findUserById(id)
  } catch (error) {
    if (isDuplicate(error)) {
      throw new HttpError(409, '邮箱已注册')
    }
    throw error
  }
}

export async function loginUser(input: LoginInput) {
  const row = await findUserRowByEmail(input.email)
  if (!row || !(await bcrypt.compare(input.password, row.password_hash))) {
    throw new HttpError(401, '邮箱或密码不正确')
  }

  const user = toPublic(row)
  const token = jwt.sign({ sub: String(user.id) }, env.jwtSecret, { expiresIn: 60 * 60 * 24 * 7 })
  return { token, user }
}
