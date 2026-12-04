import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ message: err.issues[0]?.message ?? '参数不正确' })
    return
  }

  console.error(err)
  res.status(500).json({ message: '服务器错误' })
}
