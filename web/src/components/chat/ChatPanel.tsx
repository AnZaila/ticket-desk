import { useState } from 'react'
import { App, Button, Card, Input, Space, Typography } from 'antd'
import { streamChat } from '../../services/chat.ts'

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
      await streamChat(text, (delta) => setAnswer((current) => current + delta))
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
