import { useState } from 'react'
import { App, Button, Card, Form, Input, Typography } from 'antd'
import { Navigate, useNavigate } from 'react-router'
import { client, errorMessage, type SessionResponse } from '../api/client.ts'
import { useSession } from '../auth/session.ts'

type AuthValues = {
  email: string
  password: string
  name?: string
}

export function LoginPage() {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const token = useSession((state) => state.token)
  const setSession = useSession((state) => state.setSession)
  const [registering, setRegistering] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (token) return <Navigate to="/" replace />

  async function finish(values: AuthValues) {
    setSubmitting(true)
    try {
      if (registering) {
        await client.post('/auth/register', values)
      }
      const { data } = await client.post<SessionResponse>('/auth/login', {
        email: values.email,
        password: values.password,
      })
      setSession(data.token, data.user)
      navigate('/')
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', background: '#f5f5f5' }}>
      <Card style={{ width: 380 }}>
        <Typography.Title level={3}>{registering ? '注册' : '登录'}</Typography.Title>
        <Form layout="vertical" onFinish={finish}>
          {registering ? (
            <Form.Item label="姓名" name="name" rules={[{ required: true, message: '请输入姓名' }]}>
              <Input />
            </Form.Item>
          ) : null}
          <Form.Item
            label="邮箱"
            name="email"
            rules={[{ required: true, type: 'email', message: '请输入正确的邮箱' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="密码" name="password" rules={[{ required: true, min: 6, message: '密码至少 6 位' }]}>
            <Input.Password />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={submitting}>
            {registering ? '注册并登录' : '登录'}
          </Button>
        </Form>
        <Button type="link" onClick={() => setRegistering((value) => !value)} style={{ paddingLeft: 0 }}>
          {registering ? '已有账号，去登录' : '没有账号，去注册'}
        </Button>
      </Card>
    </div>
  )
}
