import { ticketStatusSchema, type PublicUser, type TicketStatus } from '@ticket-desk/shared'
import type { RowDataPacket } from 'mysql2'
import { pool } from '../db'
import { env } from '../env'

type ChatEvent = { delta: string } | { done: true }

type OwnTicket = {
  id: number
  title: string
  status: TicketStatus
}

type ToolCall = {
  id: string
  function: { name: string; arguments?: string }
}

type ModelMessage = {
  role?: string
  content?: string | null
  tool_calls?: ToolCall[]
}

const searchTool = {
  type: 'function',
  function: {
    name: 'search_tickets',
    description: '查询当前登录用户自己提交的工单',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['open', 'doing', 'done', 'rejected'] },
      },
    },
  },
}

export function guessStatus(message: string): TicketStatus | undefined {
  if (/没处理|未处理|待处理/.test(message)) return 'open'
  if (/处理中/.test(message)) return 'doing'
  if (/完成/.test(message)) return 'done'
  if (/撤回|退回|关闭/.test(message)) return 'rejected'
  return undefined
}

async function searchOwnTickets(userId: number, status?: TicketStatus) {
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

function summary(tickets: OwnTicket[]) {
  if (tickets.length === 0) return '你没有符合条件的工单。'
  const lines = tickets.map((ticket) => `${ticket.id}. ${ticket.title}（${ticket.status}）`).join('；')
  return `你有 ${tickets.length} 条相关工单：${lines}`
}

function parseStatus(raw: string | undefined) {
  try {
    const args = JSON.parse(raw || '{}') as { status?: unknown }
    const parsed = ticketStatusSchema.safeParse(args.status)
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

async function postModel(body: unknown) {
  const response = await fetch(`${env.llmBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.llmApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw new Error(`模型请求失败 ${response.status}`)
  return (await response.json()) as { choices?: Array<{ message?: ModelMessage }> }
}

async function streamModel(messages: unknown[], write: (event: ChatEvent) => void) {
  const response = await fetch(`${env.llmBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.llmApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: env.llmModel, messages, stream: true }),
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok || !response.body) throw new Error(`模型请求失败 ${response.status}`)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') continue
      const parsed = JSON.parse(data) as { choices?: Array<{ delta?: { content?: string } }> }
      const delta = parsed.choices?.[0]?.delta?.content
      if (delta) write({ delta })
    }
  }
  write({ done: true })
}

async function answerWithModel(userId: number, message: string, write: (event: ChatEvent) => void) {
  const messages: unknown[] = [
    {
      role: 'system',
      content: '你是工单助手。需要数据时调用 search_tickets。不要询问或使用用户 id。用简短中文回答。',
    },
    { role: 'user', content: message },
  ]
  const first = await postModel({ model: env.llmModel, messages, tools: [searchTool], stream: false })
  const choice = first.choices?.[0]?.message
  const toolCall = choice?.tool_calls?.[0]
  const tickets =
    toolCall?.function.name === 'search_tickets'
      ? await searchOwnTickets(userId, parseStatus(toolCall.function.arguments))
      : await searchOwnTickets(userId, guessStatus(message))

  if (toolCall?.function.name === 'search_tickets') {
    messages.push(choice)
    messages.push({ role: 'tool', tool_call_id: toolCall.id, content: JSON.stringify(tickets) })
  } else {
    messages.push({ role: 'system', content: `当前用户的查询结果：${JSON.stringify(tickets)}` })
  }
  await streamModel(messages, write)
}

export async function streamChat(user: PublicUser, message: string, write: (event: ChatEvent) => void) {
  const guessed = guessStatus(message)
  try {
    if (!env.llmApiKey) {
      write({ delta: summary(await searchOwnTickets(user.id, guessed)) })
      write({ done: true })
      return
    }
    await answerWithModel(user.id, message, write)
  } catch (error) {
    console.error(error)
    write({ delta: summary(await searchOwnTickets(user.id, guessed)) })
    write({ done: true })
  }
}
