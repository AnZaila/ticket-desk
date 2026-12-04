import { useState } from 'react'
import { App, Button, Card, Input, Space, Typography } from 'antd'

export function ChatPanel() {
  const { message } = App.useApp()
  const [question, setQuestion] = useState('我还有几个没处理的？')
  const [answer, setAnswer] = useState('')
  const [pending, setPending] = useState(false)

  async function ask() {
    const text = question.trim()
    if (!text) return
    setPending(true)
    setAnswer('')
    try {
      const token = localStorage.getItem('ticket-token')
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ message: text }),
      })
      if (!response.ok || !response.body) {
        message.error('对话失败')
        return
      }
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop() ?? ''
        for (const part of parts) {
          const line = part.split('\n').find((item) => item.startsWith('data:'))
          if (!line) continue
          const event = JSON.parse(line.slice(5).trim()) as { delta?: string }
          if (event.delta) setAnswer((current) => current + event.delta)
        }
      }
    } catch {
      message.error('对话失败')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card title="询问我的工单">
      <Space orientation="vertical" style={{ display: 'flex' }}>
        <Input.TextArea rows={3} value={question} onChange={(event) => setQuestion(event.target.value)} />
        <Button type="primary" loading={pending} onClick={ask}>
          发送
        </Button>
        <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
          {answer || '回答会显示在这里'}
        </Typography.Paragraph>
      </Space>
    </Card>
  )
}
