import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { routes } from '@/app/routes'
import './index.css'

// 가짜 데이터에는 정답이 있다. mock 모드로 지정했을 때만 넣고, 다른 빌드에서는 파일째 빠진다
if (import.meta.env.MODE === 'mock') (await import('@/mocks/server')).installMockServer()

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
