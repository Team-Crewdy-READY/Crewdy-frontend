import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import { reportError, startErrorReport } from '@/shared/errors/report'
import './index.css'

void startErrorReport()

// 가짜 데이터에는 정답이 있다. mock 모드로 지정했을 때만 넣고, 다른 빌드에서는 파일째 빠진다
if (import.meta.env.MODE === 'mock') (await import('@/mocks/server')).installMockServer()

const router = createBrowserRouter(routes)
const queryClient = createQueryClient(router)

/** 화면을 그리다 난 오류는 RouteError가 받아 window까지 오지 않는다 */
function onRenderError(error: unknown) {
  console.error(error)
  reportError(error)
}

createRoot(document.getElementById('root')!, { onCaughtError: onRenderError, onUncaughtError: onRenderError }).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
