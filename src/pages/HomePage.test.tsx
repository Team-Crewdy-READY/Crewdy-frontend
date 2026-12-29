import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { routes } from '@/app/routes'
import { me } from '@/mocks/account'
import { installMockServer } from '@/mocks/server'

const realFetch = globalThis.fetch
let failing: string | null
let called: string[]
beforeEach(() => {
  failing = null
  called = []
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
})

function open(state: string) {
  history.replaceState(null, '', `/?state=${state}`)
  installMockServer(0)
  const mockFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    called.push(String(input))
    if (input === failing) throw new TypeError('offline')
    return mockFetch(input, init)
  }
  const router = createMemoryRouter(routes, { initialEntries: ['/'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
const button = (name: string) => screen.findByRole('button', { name })

test('[인수 조건 10] 풀기 전이면 [오늘의 학습 시작]과 문제가 나온 이유가 보인다', async () => {
  const router = open('l2')
  fireEvent.click(await button('오늘의 학습 시작'))
  expect(router.state.location.pathname).toBe('/study')
  await router.navigate('/')
  expect(await screen.findByText('이연습님, 오늘은 20문제예요')).toBeTruthy()
  expect(screen.getByText('시험까지 46일 · 목표 700점')).toBeTruthy()
  expect(screen.getByText('새 문제 0/20')).toBeTruthy()
  expect(screen.getByText('12문제 중 5개 정답이라 3문제 넣었어요').parentElement?.textContent).toContain('전치사 (약한 유형)')
  expect(screen.getByText('9문제 중 4개 정답이라 3문제 넣었어요').parentElement?.textContent).toContain('접속사 (더 확인해 볼 유형)')
  expect(screen.getByText('적게 푼 유형 5개에서 14문제')).toBeTruthy()
  expect(document.body.textContent).not.toMatch(/목표 점수가 나|AI가 구성한/)
})

test('[인수 조건 11] 12문제를 풀고 나갔으면 [이어 풀기]와 남은 문제 8개가 보인다', async () => {
  open('solving')
  expect(await button('이어 풀기')).toBeTruthy()
  expect(screen.getByText(/남은 문제 8개/)).toBeTruthy()
})

test('[인수 조건 12] 모두 풀었으면 완료와 맞힌 수가 보이고 오늘 결과로 간다', async () => {
  const router = open('done')
  expect(await screen.findByText('오늘의 학습 완료')).toBeTruthy()
  expect(screen.getByText('20문제 중 13문제 맞혔어요')).toBeTruthy()
  fireEvent.click(await button('오늘 결과 보기'))
  expect(router.state.location.pathname).toBe('/study/result')
})

test.each([
  ['skipped', /아직 약한 유형을 찾는 중이에요/],
  ['noweak', /정답률이 낮은 유형이 없어/],
])('[인수 조건 13] %s 이면 그 까닭이 보인다', async (state, message) => {
  open(state)
  expect(await screen.findByText(message)).toBeTruthy()
})

test('[인수 조건 15] 새 문제가 15개면 모자란다고 알리고, 0개면 오답 복습으로 안내한다', async () => {
  open('short')
  expect(await screen.findByText('새 문제가 모자라 오늘은 15문제예요')).toBeTruthy()
  cleanup()
  const router = open('empty')
  expect(await screen.findByText('새로 풀 문제가 없어요')).toBeTruthy()
  expect(screen.queryByText('오늘의 학습 완료')).toBeNull()
  expect(screen.queryByText('이 문제가 나온 이유')).toBeNull()
  fireEvent.click(await button('오답 복습 하기'))
  expect(router.state.location.pathname).toBe('/reviews')
})

test('[인수 조건 17] 세트를 못 불러오면 큰 버튼 자리에만 [다시 시도]가 보인다', async () => {
  failing = '/api/study/today'
  open('l2')
  expect((await screen.findByRole('alert')).textContent).toContain('오늘의 문제를 불러오지 못했어요')
  expect(screen.getByText('시험까지 46일 · 목표 700점')).toBeTruthy()
  failing = null
  fireEvent.click(await button('다시 시도'))
  expect(await button('오늘의 학습 시작')).toBeTruthy()
})

test('[화면설계 2-1] 목표를 저장한 적이 없으면 세트를 만들지 않고 목표 설정으로 보낸다', async () => {
  const router = open('')
  expect(await screen.findByRole('heading', { name: '목표 설정' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/goal')
  expect(called).not.toContain('/api/study/today')
})

test('[인수 조건 2, 화면설계 3-2] 건너뛴 사람은 홈에 남고 목표를 정하라고 안내한다', async () => {
  const router = open('skipped')
  fireEvent.click(await button('목표 정하기'))
  expect(router.state.location.pathname).toBe('/goal')
})

test.each([
  ['2027-01-13', '오늘이 시험일이에요 · 목표 700점'],
  ['2027-01-12', '목표 700점'],
  [null, '목표 700점'],
])('[화면설계 3-2] 시험일이 %s 이면 "%s"', async (examDate, text) => {
  open('l2')
  me.goal = { targetScore: 700, examDate, dailyCount: null }
  expect(await screen.findByText(text)).toBeTruthy()
})
