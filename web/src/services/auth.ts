import type { PublicUser } from '../domain/rules.ts'
import { client } from './http.ts'

export type SessionResponse = {
  token: string
  user: PublicUser
}

export async function register(values: { email: string; password: string; name?: string }) {
  await client.post('/auth/register', values)
}

export async function login(email: string, password: string) {
  const { data } = await client.post<SessionResponse>('/auth/login', { email, password })
  return data
}

export async function fetchCurrentUser() {
  const { data } = await client.get<{ user: PublicUser }>('/auth/me')
  return data.user
}
