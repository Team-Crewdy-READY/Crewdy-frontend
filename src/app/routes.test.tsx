import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { me } from '@/mocks/account'
import { installMockServer } from '@/mocks/server'
import { routes } from './routes'

const realFetch = globalThis.fetch
beforeEach(() => {
  installMockServer(0)
  // 목표가 없으면 홈이 목표 설정으로 보낸다
  me.goal = { targetScore: null, examDate: null, dailyCount: null }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

function open(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  )
}

test.each([
  ['/', '홈', '학습자 메뉴'],
  ['/reviews', '오답 복습', '학습자 메뉴'],
  ['/words', '어휘', '학습자 메뉴'],
  ['/progress', '내 학습 현황', '학습자 메뉴'],
  ['/goal', '목표 설정', null],
  ['/study', '문제 풀이', null],
  ['/study/result', '오늘 결과', null],
  ['/admin/questions', '문제 목록', '관리자 메뉴'],
  ['/nowhere', '없는 화면이에요', null],
])('[화면설계 1·2장] %s 은 "%s" 화면이고 메뉴는 %s', async (path, title, menu) => {
  open(path)
  expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
  expect(screen.queryByRole('navigation')?.getAttribute('aria-label') ?? null).toBe(menu)
})

test('[화면설계 4장] 불러오는 중을 보이고, 오류면 다시 시도로 이어진다', async () => {
  const mockFetch = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('offline')).mockImplementation(mockFetch)
  open('/')
  expect(screen.getByRole('status').textContent).toContain('불러오는 중')
  expect(await screen.findByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})

test('[화면설계 2장] 풀이 화면은 오늘 세트의 진행을 보이고, 나가기를 누르면 홈으로 간다', async () => {
  open('/study')
  const progress = await screen.findByRole<HTMLProgressElement>('progressbar', { name: '학습 진행' })
  expect([progress.value, progress.max]).toEqual([0, 20])
  fireEvent.click(screen.getByRole('button', { name: '나가기' }))
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})
