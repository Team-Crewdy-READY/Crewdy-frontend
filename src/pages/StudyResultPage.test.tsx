import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { routes } from '@/app/routes'
import { topCauseText } from '@/features/learning/causes'
import type { StudySet } from '@/features/learning/types'
import { analysisMock } from '@/mocks/analysis'
import { installMockServer } from '@/mocks/server'

const realFetch = globalThis.fetch
let failing: string | null
/** 세트의 응답을 바꿔 본다 */
let change: (set: StudySet) => void
beforeEach(() => {
  failing = null
  change = () => {}
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
})

function open(state: string) {
  history.replaceState(null, '', `/?state=${state}`)
  installMockServer(0)
  const mockFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    if (input === failing) throw new TypeError('offline')
    const response = await mockFetch(input, init)
    if (input !== '/api/study/today') return response
    const set = (await response.json()) as StudySet
    change(set)
    return Response.json(set)
  }
  const router = createMemoryRouter(routes, { initialEntries: ['/study/result'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
const card = async (name: string) => (await screen.findByRole('region', { name })).textContent

test('[인수 조건 20, 21] 맞힘, 틀림, 시간, 첫 결과가 보이고 [다시 보기]로 해설을 본다', async () => {
  const router = open('done')
  expect(await screen.findByRole('heading', { level: 1, name: '오늘의 학습 완료' })).toBeTruthy()
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(screen.getByText('20문제 중 13개 맞혔어요')).toBeTruthy()
  expect(screen.getByText('맞힘 13 · 틀림 7 · 문제 푼 시간 8분')).toBeTruthy()
  expect(await card('첫 결과 · 아직 확인 중')).toBe(
    '첫 결과 · 아직 확인 중품사·문장 구조60%5문제 중 3개동사·준동사60%5문제 중 3개전치사·접속사60%5문제 중 3개어휘·표현80%5문제 중 4개',
  )
  expect(await card('취약점 분석')).toContain('아직 약한 유형을 찾는 중이에요')
  expect(await card('틀린 원인')).toBe('틀린 원인함정 보기가 3개로 가장 많아요')
  expect(document.body.textContent).not.toMatch(/채점 제외|약한 유형 \(|해설/)
  fireEvent.click(screen.getByRole('button', { name: '다시 보기' }))
  expect(screen.getAllByText(/^고른 답/)).toHaveLength(7)
  expect(screen.getByText('고른 답 모르겠어요')).toBeTruthy()
  expect(await screen.findByRole('link', { name: '어휘 뜻 고르기 10개' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '내 학습 현황 보기' }))
  expect(router.state.location.pathname).toBe('/progress')
})

test('[인수 조건 25] 모두 맞혔으면 틀린 문제가 없다고 알리고 틀린 원인 칸이 없다', async () => {
  change = ({ items }) => items.forEach(({ result }) => Object.assign(result!, { correct: true, cause: null }))
  open('done')
  expect(await screen.findByText('틀린 문제가 없어요')).toBeTruthy()
  expect(screen.queryByText('틀린 원인')).toBeNull()
  expect(screen.queryByRole('button', { name: '다시 보기' })).toBeNull()
})

test('[D-042] 숨긴 문제는 맞힘과 틀림에서 빼고 채점 제외로 보인다', async () => {
  change = ({ items }) => {
    items.find(({ result }) => !result!.correct)!.excluded = true
  }
  open('done')
  expect(await screen.findByText('19문제 중 13개 맞혔어요')).toBeTruthy()
  expect(screen.getByText(/틀림 6 · 채점 제외 1 · 문제 푼 시간 8분/)).toBeTruthy()
})

test('[화면설계 2-1] 오늘 세트를 다 풀지 않고 열면 홈으로 보낸다', async () => {
  const router = open('solving')
  expect(await screen.findByRole('button', { name: '이어 풀기' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/')
})

test('[기획안 5-5] 원인이 붙은 오답이 5개일 때부터 보이고, 가장 많은 원인이 여럿이면 함께 적는다', () => {
  expect(topCauseText(['TRAP', 'TRAP', 'TRAP', 'TRAP'])).toBeNull()
  expect(topCauseText(['RUSHED', 'RUSHED', 'RUSHED', 'VOCA', 'TRAP'])).toBe('서두름이 3개로 가장 많아요')
  expect(topCauseText(['TRAP', 'TRAP', 'VOCA', 'VOCA', 'GRAMMAR'])).toBe('함정 보기, 어휘가 2개씩 있어요')
})

test('[인수 조건 27] 첫 결과를 못 불러오면 그 칸에만 [다시 시도]가 보인다', async () => {
  failing = '/api/me/progress'
  open('done')
  expect((await screen.findByRole('alert')).textContent).toContain('불러오지 못했어요')
  expect(screen.getByText('맞힘 13 · 틀림 7 · 문제 푼 시간 8분')).toBeTruthy()
  failing = null
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('첫 결과 · 아직 확인 중')).toBeTruthy()
})

test('[화면설계 3-4] 분석을 2초마다 다시 묻고, 오면 오늘 틀린 문제의 해설을 연다', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  open('l2done')
  expect(await screen.findByText('분석하고 있어요')).toBeTruthy()
  await act(() => vi.advanceTimersByTimeAsync(4_500))
  const text = await card('1월 13일 학습 분석')
  expect(text).toMatch(/AI 분석예시.*할 일:.*AI가 쓴 글이라 틀릴 수 있어요/)
  fireEvent.click(screen.getByRole('button', { name: '틀린 문제 해설' }))
  expect(screen.getAllByText(/^고른 답/)).toHaveLength(2)
})

test('[화면설계 3-4] 20초가 지나면 그만 묻고 나중에 볼 수 있다고 알린다', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  open('pending')
  expect(await screen.findByText('분석하고 있어요')).toBeTruthy()
  await act(() => vi.advanceTimersByTimeAsync(20_500))
  expect(screen.getByText('나중에 내 학습 현황에서 볼 수 있어요')).toBeTruthy()
  const fetching = vi.spyOn(globalThis, 'fetch')
  await act(() => vi.advanceTimersByTimeAsync(10_000))
  expect(fetching).not.toHaveBeenCalled()
  expect(screen.getByText('20문제 중 18개 맞혔어요')).toBeTruthy()
})

test('[인수 조건 26] 정해진 문장이면 "기본 분석"이고 "AI 분석"이라고 쓰지 않는다', async () => {
  open('fallback')
  const text = await card('1월 13일 학습 분석')
  expect(text).toMatch(/기본 분석예시.*AI 대신 정해진 문장으로 보여 드려요/)
  expect(text).not.toContain('AI 분석')
})

test('[검증시나리오 7장] 기다리던 분석이 FALLBACK으로 오면 정해진 문장으로 바뀐다', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  open('pending')
  expect(await screen.findByText('분석하고 있어요')).toBeTruthy()
  Object.assign(analysisMock, { kind: 'RULE', pendingLeft: 0 })
  await act(() => vi.advanceTimersByTimeAsync(2_500))
  const text = await card('1월 13일 학습 분석')
  expect(text).toContain('기본 분석')
  expect(text).not.toContain('AI 분석')
})

test('[인수 조건 27] 분석을 못 불러오면 그 칸에만 [다시 시도]가 보인다', async () => {
  failing = '/api/me/analysis'
  open('done')
  expect((await screen.findByRole('alert')).textContent).toContain('불러오지 못했어요')
  expect(await card('취약점 분석')).toContain('다시 시도')
  expect(screen.getByText('맞힘 13 · 틀림 7 · 문제 푼 시간 8분')).toBeTruthy()
  failing = null
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('아직 약한 유형을 찾는 중이에요')).toBeTruthy()
})
