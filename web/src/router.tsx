import { createBrowserRouter } from 'react-router'
import { AppLayout } from './layouts/AppLayout.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { TicketDetailPage } from './pages/TicketDetailPage.tsx'
import { TicketListPage } from './pages/TicketListPage.tsx'

export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: TicketListPage },
      { path: 'tickets/:id', Component: TicketDetailPage },
    ],
  },
])
