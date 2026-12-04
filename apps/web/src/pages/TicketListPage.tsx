import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Button, Form, Input, Modal, Result, Select, Space, Table, Tag } from 'antd'
import { useNavigate } from 'react-router'
import { priorityLabel, prioritySchema, statusLabel, ticketStatuses, type TicketStatus } from '@ticket-desk/shared'
import { client, errorMessage, type Ticket, type TicketList } from '../api/client'

type Draft = {
  title: string
  body: string
  priority?: 'low' | 'medium' | 'high'
}

export function TicketListPage() {
  const { message } = App.useApp()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<TicketStatus | undefined>()
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)

  const tickets = useQuery({
    queryKey: ['tickets', page, status ?? '', keyword],
    queryFn: async () => {
      const { data } = await client.get<TicketList>('/tickets', {
        params: { page, pageSize: 10, status, q: keyword || undefined },
      })
      return data
    },
  })

  const createTicket = useMutation({
    mutationFn: async (values: Draft) => {
      await client.post('/tickets', values)
    },
    onSuccess: async () => {
      setOpen(false)
      await queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
    onError: (error) => message.error(errorMessage(error)),
  })

  if (tickets.isError) {
    return (
      <Result
        status="error"
        title="工单列表加载失败"
        extra={<Button onClick={() => tickets.refetch()}>重试</Button>}
      />
    )
  }

  return (
    <Space direction="vertical" size={16} style={{ display: 'flex' }}>
      <Space>
        <Select
          allowClear
          placeholder="状态"
          style={{ width: 140 }}
          value={status}
          options={ticketStatuses.map((item) => ({ value: item, label: statusLabel[item] }))}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        />
        <Input.Search
          allowClear
          placeholder="搜索标题"
          onSearch={(value) => {
            setKeyword(value.trim())
            setPage(1)
          }}
          style={{ width: 240 }}
        />
        <Button type="primary" onClick={() => setOpen(true)}>
          新建工单
        </Button>
      </Space>
      <Table<Ticket>
        rowKey="id"
        loading={tickets.isLoading}
        dataSource={tickets.data?.items ?? []}
        locale={{ emptyText: '还没有工单' }}
        pagination={{
          current: page,
          pageSize: 10,
          total: tickets.data?.total ?? 0,
          onChange: setPage,
        }}
        columns={[
          { title: '编号', dataIndex: 'id', width: 80 },
          { title: '标题', dataIndex: 'title' },
          {
            title: '状态',
            dataIndex: 'status',
            render: (value: TicketStatus) => <Tag>{statusLabel[value]}</Tag>,
          },
          {
            title: '优先级',
            dataIndex: 'priority',
            render: (value: Ticket['priority']) => priorityLabel[value],
          },
          { title: '提交人', dataIndex: 'creatorName' },
          { title: '更新时间', dataIndex: 'updatedAt' },
          {
            title: '操作',
            render: (_, record) => (
              <Button type="link" onClick={() => navigate(`/tickets/${record.id}`)}>
                查看
              </Button>
            ),
          },
        ]}
      />
      <Modal title="新建工单" open={open} onCancel={() => setOpen(false)} footer={null} destroyOnHidden>
        <Form<Draft>
          layout="vertical"
          onFinish={(values) => createTicket.mutate(values)}
        >
          <Form.Item label="标题" name="title" rules={[{ required: true, message: '请输入标题' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="内容" name="body" rules={[{ required: true, message: '请输入内容' }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item label="优先级" name="priority" initialValue="medium">
            <Select options={prioritySchema.options.map((item) => ({ value: item, label: priorityLabel[item] }))} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={createTicket.isPending}>
            提交
          </Button>
        </Form>
      </Modal>
    </Space>
  )
}
