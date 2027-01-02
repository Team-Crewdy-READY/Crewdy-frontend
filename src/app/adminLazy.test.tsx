import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { me } from '@/mocks/account'
import { installMockServer } from '@/mocks/server'
import { routes } from './routes'

const loaded = vi.hoisted(() => vi.fn())
vi.mock('@/pages/admin/QuestionListPage', async (importOriginal) => {
  loaded()
  return importOriginal()
})

const realFetch = globalThis.fetch
beforeEach(() => {
  installMockServer(0)
  me.goal = { targetScore: null, examDate: null, dailyCount: null }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

function open(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  )
}

// 한 번 받은 파일은 다시 받지 않으므로 순서대로 한 테스트에서 본다
test('관리자 화면의 코드는 콘텐츠 관리자만 받고, 받는 동안에도 메뉴가 보인다', async () => {
  open('/')
  await screen.findByRole('heading', { name: '홈' })
  cleanup()
  for (const role of ['LEARNER', 'OPS_ADMIN'] as const) {
    me.role = role
    open('/admin/questions')
    await screen.findByRole('heading', { name: '볼 수 없는 화면이에요' })
    cleanup()
  }
  expect(loaded).not.toHaveBeenCalled()

  me.role = 'CONTENT_ADMIN'
  open('/admin/questions')
  expect(await screen.findByRole('navigation', { name: '관리자 메뉴' })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toContain('불러오는 중')
  expect(await screen.findByRole('heading', { level: 1, name: '문제 목록' })).toBeTruthy()
  expect(loaded).toHaveBeenCalledTimes(1)
})
