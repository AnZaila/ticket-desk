export async function streamChat(message: string, onDelta: (delta: string) => void) {
  const token = localStorage.getItem('ticket-token')
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({ message }),
  })
  if (!response.ok || !response.body) {
    throw new Error('对话失败')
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
      if (event.delta) onDelta(event.delta)
    }
  }
}
