import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider } from 'antd'
import { RouterProvider } from 'react-router'
import { router } from './router/index.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
})

export function App() {
  return (
    <ConfigProvider>
      <AntdApp>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </AntdApp>
    </ConfigProvider>
  )
}
