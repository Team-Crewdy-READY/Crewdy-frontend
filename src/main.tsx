import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { routes } from '@/app/routes'
import { installMockServer } from '@/mocks/server'
import './index.css'

installMockServer()

// 다시 시도는 화면의 버튼으로 한다. 자동으로 되풀이하면 오류가 늦게 보인다.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
