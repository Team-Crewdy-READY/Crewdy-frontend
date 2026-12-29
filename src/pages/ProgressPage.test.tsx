import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { routes } from '@/app/routes'
import { installMockServer } from '@/mocks/server'

const realFetch = globalThis.fetch
let failing: string | null
let failed: string[]
beforeEach(() => {
  failing = null
  failed = []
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
    if (input === failing) {
      failed.push(input)
      throw new TypeError('offline')
    }
    return mockFetch(input, init)
  }
  const router = createMemoryRouter(routes, { initialEntries: ['/progress'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
/** 제목이 이것인 칸의 글 */
const card = async (name: string | RegExp) => (await screen.findByRole('region', { name })).textContent

test('[인수 조건 28] 해결한 문제와 목표에 들어간 문제를 나눠 보인다', async () => {
  open('l2')
  await screen.findByText('이번 주 목표 24% 달성')
  expect(await card('이번 주')).toBe(
    '이번 주이번 주에 해결한 문제 44맞힘 33 · 틀림 10 · 채점 제외 1목표에 들어간 문제 34이번 주 목표 24% 달성34/140문제복습 5문제 · 어휘 10개',
  )
  expect(screen.getByText('시험까지 46일')).toBeTruthy()
  expect(await card('학습 시간과 학습한 날')).toContain('오늘 0분 · 이번 주 20분')
  expect(screen.getAllByRole('listitem').filter(({ textContent }) => textContent?.endsWith('학습함')).map(({ textContent }) => textContent?.[0])).toEqual(['월', '화'])
  expect(await card('틀린 원인')).toBe('틀린 원인함정 보기 10알 수 없음 6서두름 2어휘 2문법 1개념 부족 1')
})

test('[화면설계 3-7] 정답률이 낮은 유형부터 셋을 보이고, 펼치면 모두 보인다', async () => {
  open('l2')
  await screen.findByRole('button', { name: '펼치기' })
  const rows = async () => (await screen.findByRole('region', { name: '유형별 정답률' })).querySelectorAll('li')
  expect([...(await rows())].map(({ textContent }) => textContent)).toEqual([
    '전치사42%12문제지난주보다 +2%p약한 유형',
    '접속사44%9문제지난주보다 -16%p더 확인해 볼 유형',
    '시제75%20문제지난주보다 +35%p',
  ])
  fireEvent.click(screen.getByRole('button', { name: '펼치기' }))
  expect(await rows()).toHaveLength(8)
})

test('[인수 조건 31, 32, 37] 표본이 모자라면 푼 수를 보이고, 예상 점수에는 숫자가 없다', async () => {
  open('done')
  await screen.findByText(/^맞힘/)
  expect(await card('유형별 정답률')).toMatch(/\d\/5문제 풀었어요/)
  expect(await card('예상 점수')).toBe('예상 점수아직 계산할 수 없어요LC, Part 6, Part 7 문제가 더 필요해요')
  expect(document.body.textContent).not.toContain('채점 제외')
})

test('[인수 조건 35] 푼 문제가 없으면 안내와 [오늘의 학습 시작]이 보이고 정답률은 0%가 아니다', async () => {
  const router = open('skipped')
  expect(await screen.findByText('아직 푼 문제가 없어요')).toBeTruthy()
  expect(await card('유형별 정답률')).toContain('0/5문제 풀었어요')
  expect(await card('유형별 정답률')).not.toContain('%')
  expect(screen.queryByText('틀린 원인')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '오늘의 학습 시작' }))
  expect(router.state.location.pathname).toBe('/study')
})

test('[인수 조건 36] 이번 주 목표만 안 오면 그 자리에만 [다시 시도]가 보인다', async () => {
  failing = '/api/me/plan'
  open('l2')
  expect(await screen.findByText('이번 주 목표를 불러오지 못했어요')).toBeTruthy()
  expect(await screen.findByText('맞힘 33 · 틀림 10 · 채점 제외 1')).toBeTruthy()
  failing = null
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('이번 주 목표 24% 달성')).toBeTruthy()
})

test('[화면설계 3-7] 학습 현황이 안 오면 칸마다 알리고, 하나만 눌러도 모두 다시 불러온다', async () => {
  failing = '/api/me/progress'
  open('l2')
  await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(5))
  for (const title of ['이번 주', '학습 시간과 학습한 날', '유형별 정답률', '틀린 원인', '예상 점수']) {
    expect(await card(title)).toBe(`${title}불러오지 못했어요 다시 시도`)
  }
  failing = null
  fireEvent.click(screen.getAllByRole('button', { name: '다시 시도' })[0]!)
  expect(await screen.findByText('맞힘 33 · 틀림 10 · 채점 제외 1')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

test.each(['/api/me/progress', '/api/me/plan'])('[화면설계 3-7] %s 를 다시 불러오다 실패하면 전에 받은 값만 보인다', async (api) => {
  const router = open('l2')
  await screen.findByText('이번 주 목표 24% 달성')
  await act(() => router.navigate('/reviews'))
  failing = api
  await act(() => router.navigate('/progress'))
  await waitFor(() => expect(failed).toContain(api))
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(screen.getAllByRole('region', { name: '이번 주' })).toHaveLength(1)
  expect(screen.getByText('이번 주 목표 24% 달성')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('[D04] 오늘 세트를 다 풀지 않았으면 가장 최근 분석을 그 날짜와 함께 보이고 해설 버튼은 없다', async () => {
  open('l2')
  const text = await card('1월 12일 학습 분석')
  expect(text).toMatch(/AI 분석예시.*AI가 쓴 글이라 틀릴 수 있어요/)
  expect(screen.queryByRole('button', { name: '틀린 문제 해설' })).toBeNull()
})
