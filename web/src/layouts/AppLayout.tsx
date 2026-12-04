import { useEffect, useState } from 'react'
import { Button, Layout, Spin } from 'antd'
import { Navigate, Outlet, useNavigate } from 'react-router'
import { client } from '../api/client.ts'
import { useSession } from '../auth/session.ts'

export function AppLayout() {
  const navigate = useNavigate()
  const token = useSession((state) => state.token)
  const user = useSession((state) => state.user)
  const setSession = useSession((state) => state.setSession)
  const clear = useSession((state) => state.clear)
  const [ready, setReady] = useState(!token)

  useEffect(() => {
    if (!token) return
    let ignore = false
    client
      .get<{ user: NonNullable<typeof user> }>('/auth/me')
      .then((response) => {
        if (!ignore) setSession(token, response.data.user)
      })
      .catch(() => {
        if (!ignore) clear()
      })
      .finally(() => {
        if (!ignore) setReady(true)
      })
    return () => {
      ignore = true
    }
  }, [token, setSession, clear])

  if (!token) return <Navigate to="/login" replace />
  if (!ready || !user) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <Spin />
      </div>
    )
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: '#fff', fontSize: 16 }}>工单台</span>
        <span style={{ color: '#fff' }}>
          {user.name}（{user.role === 'handler' ? '处理人' : '提交人'}）
          <Button
            style={{ marginLeft: 16 }}
            onClick={() => {
              clear()
              navigate('/login')
            }}
          >
            退出
          </Button>
        </span>
      </Layout.Header>
      <Layout.Content style={{ padding: 24 }}>
        <Outlet />
      </Layout.Content>
    </Layout>
  )
}
