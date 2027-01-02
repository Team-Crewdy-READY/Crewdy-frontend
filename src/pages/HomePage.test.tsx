import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { routes } from '@/app/routes'
import { me } from '@/mocks/account'
import { installMockServer } from '@/mocks/server'

const realFetch = globalThis.fetch
let failing: string | null
/** 켜면 모든 요청이 끊긴다 */
let offline: boolean
/** 단어를 다 푼 상태는 가짜 데이터에 없어 여기서 만든다 */
let wordsDone: boolean
let called: string[]
let queryClient: QueryClient
beforeEach(() => {
  failing = null
  offline = false
  wordsDone = false
  called = []
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  sessionStorage.clear()
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
})

function open(state: string) {
  history.replaceState(null, '', `/?state=${state}`)
  installMockServer(0)
  const mockFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    called.push(String(input))
    if (offline || input === failing) throw new TypeError('offline')
    const response = await mockFetch(input, init)
    if (!wordsDone || input !== '/api/words/today') return response
    const { items } = await response.json()
    return Response.json({ items: items.map((item: object) => ({ ...item, result: { correct: true } })) })
  }
  const router = createMemoryRouter(routes, { initialEntries: ['/'] })
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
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
  expect(screen.getByRole('region', { name: '오늘의 학습' }).textContent).toContain('새 문제 0/20')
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
  wordsDone = true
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

test.each([
  ['l2done', '오늘 복습 다시 풀기', '/reviews'],
  ['done', '어휘 뜻 고르기', '/words'],
])('[화면설계 3-2] %s 이면 큰 버튼이 [%s]다', async (state, name, path) => {
  const router = open(state)
  fireEvent.click(await button(name))
  expect(router.state.location.pathname).toBe(path)
})

test('[인수 조건 10, 18] 이번 주 목표와 복습·어휘·개념 자료 줄이 보이고 개념 자료는 누를 수 없다', async () => {
  open('lesson')
  expect(await screen.findByRole('heading', { name: '이번 주 목표 24% 달성' })).toBeTruthy()
  expect(screen.getByText('34/140문제')).toBeTruthy()
  expect(await screen.findByText('이번 주 2일 학습 · 집중할 유형: 전치사')).toBeTruthy()
  expect((await screen.findByRole('link', { name: /오늘 복습 5문제/ })).textContent).toContain('나머지 14개는 다음에 나와요')
  expect(await screen.findByRole('link', { name: '어휘 뜻 고르기 10개' })).toBeTruthy()
  expect((await screen.findByText('개념 자료 · 시간 전치사')).closest('a, button')).toBeNull()
})

test('[화면설계 3-2] 복습과 개념 자료가 없으면 줄을 숨기고, 단어를 다 풀었으면 완료로 보인다', async () => {
  wordsDone = true
  open('done')
  expect(await screen.findByText('오늘 어휘 완료')).toBeTruthy()
  expect(await screen.findByText('20/100문제')).toBeTruthy()
  expect(screen.queryByText(/오늘 복습|개념 자료/)).toBeNull()
})

test.each([
  ['/api/me/plan', '이번 주 목표를 불러오지 못했어요', '34/140문제'],
  ['/api/reviews/today', '오늘 복습을 불러오지 못했어요', /오늘 복습 5문제/],
])('[인수 조건 17] %s 만 실패하면 그 칸만 [다시 시도]가 보인다', async (path, message, content) => {
  failing = path
  open('l2')
  expect(await screen.findByText(message)).toBeTruthy()
  expect(await button('오늘의 학습 시작')).toBeTruthy()
  failing = null
  fireEvent.click(await button('다시 시도'))
  expect(await screen.findByText(content)).toBeTruthy()
})

test.each(['l2', 'noweak', 'lesson'])('[API명세서 1-6] %s: 연결이 끊긴 채 다시 불러도 보던 홈이 그대로 남는다', async (state) => {
  open(state)
  await button('오늘의 학습 시작')
  await screen.findByRole('link', { name: /어휘/ })
  await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
  const before = document.body.textContent
  offline = true
  await act(async () => {
    await queryClient.invalidateQueries()
    // 화면은 조회가 끝난 다음 차례에 그려진다
    await new Promise((done) => setTimeout(done, 20))
  })
  expect(queryClient.getQueryCache().getAll().filter(({ state }) => state.status === 'error').length).toBeGreaterThan(4)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(document.body.textContent).toBe(before)
})

test('[화면설계 3-4] 오늘 결과에서 세트를 다시 부르지 못했고 복습과 어휘를 받은 적이 없으면, 끝없이 불러오지 않고 줄을 숨긴다', async () => {
  const router = open('l2done')
  await screen.findByRole('link', { name: /어휘/ })
  await act(() => router.navigate('/progress'))
  for (const key of ['reviews', 'words']) queryClient.removeQueries({ queryKey: [key] })
  offline = true
  await act(() => router.navigate('/study/result'))
  await act(() => new Promise((done) => setTimeout(done, 30)))
  expect(screen.getByRole('heading', { name: '오늘의 학습 완료' })).toBeTruthy()
  expect(screen.getByRole('region', { name: '나머지 할 일' }).textContent).toBe('')
})

test('[API명세서 7-2] 세트를 다시 열지 못했으면 어휘를 먼저 부르지 않는다', async () => {
  open('l2')
  await screen.findByRole('link', { name: /어휘/ })
  failing = '/api/study/today'
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: ['study'] })
    await new Promise((done) => setTimeout(done, 20))
  })
  called = []
  await act(() => queryClient.refetchQueries({ type: 'active', queryKey: ['words'] }))
  expect(called).not.toContain('/api/words/today')
  expect(await button('오늘의 학습 시작')).toBeTruthy()
})

test('[인수 조건 16] 23:50에 홈을 열면 종료 알림이 보이고, 다 푼 사람에게는 보이지 않는다', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime('2027-01-13T23:50:00+09:00')
  open('solving')
  expect(await button('종료 알림 닫기')).toBeTruthy()
  cleanup()
  open('done')
  await screen.findByText('오늘의 학습 완료')
  expect(screen.queryByText(/종료돼요/)).toBeNull()
})
