import { create } from 'zustand'
import type { PublicUser } from '@ticket-desk/shared'

type SessionState = {
  token: string | null
  user: PublicUser | null
  setSession: (token: string, user: PublicUser) => void
  clear: () => void
}

export const useSession = create<SessionState>((set) => ({
  token: localStorage.getItem('ticket-token'),
  user: null,
  setSession: (token, user) => {
    localStorage.setItem('ticket-token', token)
    set({ token, user })
  },
  clear: () => {
    localStorage.removeItem('ticket-token')
    set({ token: null, user: null })
  },
}))
