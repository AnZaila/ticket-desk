import axios from 'axios'
import type { Priority, PublicUser, TicketStatus } from '@ticket-desk/shared'
import { useSession } from '../auth/session'

export const client = axios.create({ baseURL: '/api' })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('ticket-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)
    const url = error.config?.url ?? ''
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register')
    if (error.response?.status === 401 && !isAuthAttempt) {
      useSession.getState().clear()
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

export function errorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? '请求失败'
  }
  return '请求失败'
}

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

export type TicketList = {
  items: Ticket[]
  total: number
  page: number
  pageSize: number
}

export type SessionResponse = {
  token: string
  user: PublicUser
}
