import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import './index.css'

// 가짜 데이터에는 정답이 있다. mock 모드로 지정했을 때만 넣고, 다른 빌드에서는 파일째 빠진다
if (import.meta.env.MODE === 'mock') (await import('@/mocks/server')).installMockServer()

const router = createBrowserRouter(routes)
const queryClient = createQueryClient(router)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
