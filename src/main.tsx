import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import { AppNotices } from '@/shared/pwa/AppNotices'
import { listenForInstall } from '@/shared/pwa/install'
import './index.css'

// 가짜 데이터에는 정답이 있다. mock 모드로 지정했을 때만 넣고, 다른 빌드에서는 파일째 빠진다
if (import.meta.env.MODE === 'mock') (await import('@/mocks/server')).installMockServer()

listenForInstall()
// 개발 서버와 가짜 데이터 빌드에서는 켜지 않는다. 가짜 데이터에는 정답이 있어 기기에 남기지 않는다
if (import.meta.env.PROD && import.meta.env.MODE !== 'mock' && 'serviceWorker' in navigator) {
  // 등록하지 못해도 앱은 그대로 쓴다
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}

const router = createBrowserRouter(routes)
const queryClient = createQueryClient(router)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppNotices />
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
