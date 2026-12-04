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
