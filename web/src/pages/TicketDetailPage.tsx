import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Card, Descriptions, Result, Space, Spin, Tag, Timeline } from 'antd'
import { useParams } from 'react-router'
import {
  allowedTargets,
  priorityLabel,
  statusLabel,
  transitionLabel,
  type TicketStatus,
} from '../rules.ts'
import { client, errorMessage, type Ticket, type TicketEvent } from '../api/client.ts'
import { useSession } from '../auth/session.ts'
import { ChatPanel } from '../components/ChatPanel.tsx'

export function TicketDetailPage() {
  const { message } = App.useApp()
  const params = useParams()
  const id = params.id ?? ''
  const user = useSession((state) => state.user)
  const queryClient = useQueryClient()

  const ticket = useQuery({
    queryKey: ['ticket', id],
    queryFn: async () => {
      const { data } = await client.get<{ ticket: Ticket }>(`/tickets/${id}`)
      return data.ticket
    },
  })
  const events = useQuery({
    queryKey: ['events', id],
    enabled: ticket.isSuccess,
    queryFn: async () => {
      const { data } = await client.get<{ events: TicketEvent[] }>(`/tickets/${id}/events`)
      return data.events
    },
  })
  const transition = useMutation({
    mutationFn: async (to: TicketStatus) => {
      await client.post(`/tickets/${id}/transition`, { to })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ticket', id] })
      await queryClient.invalidateQueries({ queryKey: ['events', id] })
      await queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
    onError: (error) => message.error(errorMessage(error)),
  })

  if (ticket.isLoading) return <Spin />
  if (ticket.isError || !ticket.data || !user) {
    return <Result status="error" title={errorMessage(ticket.error)} extra={<Button onClick={() => ticket.refetch()}>重试</Button>} />
  }

  const targets = allowedTargets(user.role, ticket.data.status)

  return (
    <Space orientation="vertical" size={16} style={{ display: 'flex' }}>
      <Card title={ticket.data.title}>
        <Descriptions column={1}>
          <Descriptions.Item label="状态">
            <Tag>{statusLabel[ticket.data.status]}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="优先级">{priorityLabel[ticket.data.priority]}</Descriptions.Item>
          <Descriptions.Item label="提交人">{ticket.data.creatorName}</Descriptions.Item>
          <Descriptions.Item label="内容">{ticket.data.body}</Descriptions.Item>
        </Descriptions>
        <Space>
          {targets.map((to) => (
            <Button key={to} type="primary" loading={transition.isPending} onClick={() => transition.mutate(to)}>
              {transitionLabel(user.role, to)}
            </Button>
          ))}
        </Space>
      </Card>
      <Card title="变更记录">
        {events.isLoading ? <Spin /> : null}
        {events.isError ? <Button onClick={() => events.refetch()}>记录加载失败，重试</Button> : null}
        {events.data && events.data.length === 0 ? <span>还没有变更</span> : null}
        {events.data && events.data.length > 0 ? (
          <Timeline
            items={events.data.map((event) => ({
              children: `${event.actorName}：${statusLabel[event.fromStatus]} → ${statusLabel[event.toStatus]} ${event.createdAt}`,
            }))}
          />
        ) : null}
      </Card>
      <ChatPanel />
    </Space>
  )
}
