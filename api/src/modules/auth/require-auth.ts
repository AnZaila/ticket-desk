import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import type { PublicUser } from '../../shared/rules.js'
import { env } from '../../config/env.js'
import { HttpError } from '../../common/http-error.js'
import { findUserById } from './auth.service.js'

export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.header('authorization')
  if (!header?.startsWith('Bearer ')) {
    next(new HttpError(401, '未登录'))
    return
  }

  try {
    const payload = jwt.verify(header.slice('Bearer '.length), env.jwtSecret) as { sub?: string }
    const user = payload.sub ? await findUserById(Number(payload.sub)) : null
    if (!user) {
      next(new HttpError(401, '未登录'))
      return
    }
    res.locals.user = user satisfies PublicUser
    next()
  } catch (error) {
    if (error instanceof HttpError) {
      next(error)
      return
    }
    next(new HttpError(401, '登录已失效'))
  }
}

export function currentUser(res: { locals: { user?: PublicUser } }) {
  if (!res.locals.user) {
    throw new HttpError(401, '未登录')
  }
  return res.locals.user
}
