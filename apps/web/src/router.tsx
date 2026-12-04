import { createBrowserRouter } from 'react-router'
import { AppLayout } from './layouts/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { TicketDetailPage } from './pages/TicketDetailPage'
import { TicketListPage } from './pages/TicketListPage'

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
