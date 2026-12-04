import { createBrowserRouter } from 'react-router'
import { AppLayout } from '../layouts/AppLayout.tsx'
import { LoginPage } from '../pages/login/LoginPage.tsx'
import { NotFoundPage } from '../pages/not-found/NotFoundPage.tsx'
import { TicketDetailPage } from '../pages/ticket/TicketDetailPage.tsx'
import { TicketListPage } from '../pages/ticket/TicketListPage.tsx'

export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: TicketListPage },
      { path: 'tickets/:id', Component: TicketDetailPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
