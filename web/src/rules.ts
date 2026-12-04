import { z } from 'zod'

export const priorities = ['low', 'medium', 'high'] as const
export const ticketStatuses = ['open', 'doing', 'done', 'rejected'] as const

export const prioritySchema = z.enum(priorities)
export const ticketStatusSchema = z.enum(ticketStatuses)

export const createTicketSchema = z.object({
  title: z.string().trim().min(1, '标题不能为空').max(80),
  body: z.string().trim().min(1, '内容不能为空').max(2000),
  priority: prioritySchema.optional(),
})

export type Priority = z.infer<typeof prioritySchema>
export type TicketStatus = z.infer<typeof ticketStatusSchema>
export type CreateTicketInput = z.infer<typeof createTicketSchema>

export const roles = ['reporter', 'handler'] as const
export const roleSchema = z.enum(roles)

export const registerSchema = z.object({
  email: z.string().trim().email('邮箱格式不正确'),
  name: z.string().trim().min(1, '姓名不能为空').max(32),
  password: z.string().min(6, '密码至少 6 位').max(64),
})

export const loginSchema = z.object({
  email: z.string().trim().email('邮箱格式不正确'),
  password: z.string().min(1, '请输入密码'),
})

export type Role = z.infer<typeof roleSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>

export type PublicUser = {
  id: number
  email: string
  name: string
  role: Role
}

export function canTransition(role: Role, from: TicketStatus, to: TicketStatus) {
  if (from === to || from === 'done' || from === 'rejected') return false
  if (role === 'reporter') return from === 'open' && to === 'rejected'
  if (from === 'open') return to === 'doing' || to === 'rejected'
  if (from === 'doing') return to === 'done' || to === 'rejected'
  return false
}

export function allowedTargets(role: Role, from: TicketStatus) {
  return ticketStatuses.filter((status) => canTransition(role, from, status))
}

export const statusLabel: Record<TicketStatus, string> = {
  open: '待处理',
  doing: '处理中',
  done: '已完成',
  rejected: '已关闭',
}

export const priorityLabel: Record<Priority, string> = {
  low: '低',
  medium: '中',
  high: '高',
}

export function transitionLabel(role: Role, to: TicketStatus) {
  if (to === 'doing') return '开始处理'
  if (to === 'done') return '完成'
  if (to === 'rejected') return role === 'reporter' ? '撤回' : '退回'
  return statusLabel[to]
}

export const transitionSchema = z.object({
  to: ticketStatusSchema,
})

export const chatSchema = z.object({
  message: z.string().trim().min(1, '请输入问题').max(500),
})

export type ChatInput = z.infer<typeof chatSchema>
