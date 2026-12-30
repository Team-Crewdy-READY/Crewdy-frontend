import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createQueryClient } from './queryClient'
import { routes } from './routes'

const realFetch = globalThis.fetch
/** 가짜 서버의 답을 바꿔 준다. null이면 가짜 서버가 그대로 답한다 */
let intercept: (path: string, init?: RequestInit) => Response | null
let sent: { path: string; body: unknown }[]
let me: Record<string, unknown>

const reply = (status: number, code: string) => Response.json({ code, message: '', fields: [] }, { status })
const loggedOut = () => reply(401, 'UNAUTHENTICATED')
const logOut = () => { intercept = () => loggedOut() }
const logInAs = (change: Record<string, unknown> = {}) => {
  me = { ...me, ...change }
  intercept = (path) => (path === '/api/me' ? Response.json(me) : null)
}

beforeEach(async () => {
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
  vi.resetModules()
  const { installMockServer } = await import('@/mocks/server')
  installMockServer(0)
  const mockFetch = globalThis.fetch
  me = await (await mockFetch('/api/me')).json()
  me.goal = { targetScore: null, examDate: null, dailyCount: null }
  sent = []
  logInAs()
  globalThis.fetch = async (input, init) => {
    sent.push({ path: String(input), body: init?.body ? JSON.parse(String(init.body)) : null })
    return intercept(String(input), init) ?? mockFetch(input, init)
  }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

function open(path: string, state?: unknown) {
  const router = createMemoryRouter(routes, { initialEntries: [{ pathname: path, state }] })
  const navigate = vi.spyOn(router, 'navigate')
  const queryClient = createQueryClient(router)
  // 개발할 때처럼 StrictMode로 연다. effect가 두 번 돌아도 답이 남아야 한다
  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
  return { router, navigate, queryClient }
}

const pick = async (index: number) => fireEvent.click((await screen.findAllByRole('radio'))[index]!)
const press = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }))
const checked = async () => (await screen.findAllByRole<HTMLInputElement>('radio')).findIndex((radio) => radio.checked)
const loginScreen = () => screen.findByRole('heading', { name: '다시 로그인해 주세요' })
const answerOf = (path: RegExp) => sent.filter((one) => path.test(one.path)).at(-1)?.body

/** 답을 고르고 [정답 확인]을 눌렀더니 로그인이 끝나 있었다 */
async function expireWhileSolving(index = 1) {
  await pick(index)
  logOut()
  await press(/^정답 확인/)
  await loginScreen()
}

test('[API명세서 1-6] 여러 요청이 함께 401이어도 로그인 화면으로 한 번만 가고 되풀이하지 않는다', async () => {
  const { router, navigate, queryClient } = open('/progress')
  await screen.findByRole('heading', { name: '내 학습 현황' })
  await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
  logOut()
  sent = []
  await act(() => queryClient.invalidateQueries())
  await loginScreen()
  expect(sent.length).toBeGreaterThan(1)
  expect(navigate).toHaveBeenCalledTimes(1)

  sent = []
  await press('다시 시도')
  expect((await screen.findByRole('alert')).textContent).toBe('아직 로그인되지 않았어요.')
  expect(sent.map(({ path }) => path)).toEqual(['/api/me'])
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(router.state.location.pathname).toBe('/login')
})

test('[API명세서 1-6] 처음부터 로그인하지 않았으면 로그인 화면이 보이고, 로그인하면 첫 화면으로 간다', async () => {
  logOut()
  const { router } = open('/progress')
  await loginScreen()
  expect(router.state.location.search).toBe('')
  logInAs()
  await press('다시 시도')
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})

test('[API명세서 1-6] 오늘의 학습: 같은 계정이면 고르던 답이 남고, 저절로 보내지 않으며, 시간은 null이다', async () => {
  const { router } = open('/study')
  await expireWhileSolving()
  sent = []
  logInAs()
  await press('다시 시도')
  expect(await checked()).toBe(1)
  expect(router.state.location.pathname).toBe('/study')
  expect(answerOf(/answer$/)).toBeUndefined()

  // 다시 고르기 전에 또 끊겨도 남는다
  logOut()
  await press(/^정답 확인/)
  await loginScreen()
  logInAs()
  await press('다시 시도')
  expect(await checked()).toBe(1)

  await press(/^정답 확인/)
  await press(/^다음 문제/)
  expect(answerOf(/answer$/)).toEqual({ choice: 'B', elapsedMs: null })
  expect(await checked()).toBe(-1)
  await pick(0)
  await press(/^정답 확인/)
  await screen.findByRole('button', { name: /^다음 문제/ })
  expect(answerOf(/answer$/)).toEqual({ choice: 'A', elapsedMs: expect.any(Number) })
})

test('[API명세서 1-6] 로그인 화면에 오래 있어도 고르던 답이 남는다', async () => {
  const { queryClient } = open('/study')
  await expireWhileSolving()
  expect(queryClient.getQueryCache().find({ queryKey: ['draft'] })?.gcTime).toBe(Infinity)
})

test('[FR-LRN-002] 로그인이 끝난 것이 아니라 스스로 나갔으면 고르던 답을 되살리지 않는다', async () => {
  const { router } = open('/study')
  await pick(1)
  await press(/나가기/)
  await screen.findByRole('heading', { name: '홈' })
  await act(() => router.navigate('/study'))
  expect(await checked()).toBe(-1)
})

test('[API명세서 1-6] 다른 계정이면 앞사람의 조회 결과와 고르던 답을 지우고 첫 화면으로 간다', async () => {
  const { router, queryClient } = open('/study')
  await expireWhileSolving()
  logInAs({ accountId: 2, name: '다른사람' })
  // 새 사람의 응답이 오기 전에 앞사람의 것이 보이는지 본다
  const answer = intercept
  intercept = (path) => answer(path) ?? reply(500, 'INTERNAL_ERROR')
  await press('다시 시도')
  expect(await screen.findByText(/다른사람님/)).toBeTruthy()
  expect(router.state.location.pathname).toBe('/')
  expect(queryClient.getQueryData(['draft'])).toBeUndefined()
  expect(queryClient.getQueryData(['study', 'today'])).toBeUndefined()

  intercept = answer
  await act(() => router.navigate('/study'))
  expect(await checked()).toBe(-1)
})

test('[#168] 같은 계정이어도 날짜가 바뀌었으면 답을 버리고 알린다', async () => {
  const { router, queryClient } = open('/study')
  await expireWhileSolving()
  logInAs({ today: '2027-01-14' })
  await press('다시 시도')
  expect(await screen.findByRole('heading', { name: '날짜가 바뀌었어요' })).toBeTruthy()
  expect(queryClient.getQueryData(['draft'])).toBeUndefined()
  await press('계속하기')
  expect(await checked()).toBe(-1)
  expect(router.state.location.pathname).toBe('/study')
})

test('[#168] 고르던 답이 없으면 날짜가 바뀌어도 바로 보던 화면으로 간다', async () => {
  const { queryClient } = open('/progress')
  await screen.findByRole('heading', { name: '내 학습 현황' })
  logOut()
  await act(() => queryClient.invalidateQueries())
  await loginScreen()
  logInAs({ today: '2027-01-14' })
  await press('다시 시도')
  expect(await screen.findByRole('heading', { name: '내 학습 현황' })).toBeTruthy()
})

test('[#168] 같은 날이어도 그 문제가 세트에서 빠졌으면 다른 문제에 답을 넣지 않는다', async () => {
  open('/study')
  await expireWhileSolving()
  logInAs()
  const mockSet = await (await globalThis.fetch('/api/study/today', { method: 'POST' })).json()
  mockSet.items[0].excluded = true
  const answer = intercept
  intercept = (path) => (path === '/api/study/today' ? Response.json(mockSet) : answer(path))
  await press('다시 시도')
  expect(await checked()).toBe(-1)
})

test('[API명세서 1-6] 어휘: 풀던 단어와 고르던 답이 돌아온다', async () => {
  open('/words')
  await press(/뜻 고르기 .*시작/)
  const word = (await screen.findByRole('region', { name: '뜻 고르기' })).querySelector('h2')!.textContent
  await expireWhileSolving()
  logInAs()
  await press('다시 시도')
  expect(await checked()).toBe(1)
  expect(screen.getByRole('heading', { name: word })).toBeTruthy()
  await press(/^정답 확인/)
  await screen.findByRole('button', { name: /^다음 단어/ })
  expect(answerOf(/answer$/)).toEqual({ choice: 'B', elapsedMs: null })
})

const reviewItem = (reviewId: number, round: number) => ({
  reviewId, round, part: 5, group: null, sentence: `가짜 문장 ${reviewId} -------.`, choices: { A: 'a', B: 'b', C: 'c', D: 'd' }, nextReviewDate: '2027-01-13',
})

test.each([
  ['같은 회차면 풀던 문제와 고르던 답이 돌아온다', 1, true],
  ['회차가 바뀌었으면 목록을 보인다', 2, false],
])('[API명세서 1-6] 오답 복습: %s', async (_, round, resumed) => {
  const list = (now: number) => Response.json({ items: [reviewItem(7, now), reviewItem(8, 1)], restCount: 0 })
  const loggedIn = intercept
  intercept = (path) => (path === '/api/reviews/today' ? list(1) : loggedIn(path))
  open('/reviews')
  await press(/오늘 복습 다시 풀기/)
  await expireWhileSolving()
  intercept = (path) => (path === '/api/reviews/today' ? list(round) : loggedIn(path))
  await press('다시 시도')
  if (!resumed) {
    await press(/오늘 복습 다시 풀기/)
    expect(await checked()).toBe(-1)
    return
  }
  expect(await checked()).toBe(1)
  await press(/^정답 확인/)
  await vi.waitFor(() => expect(answerOf(/answer$/)).toEqual({ round: 1, choice: 'B', elapsedMs: null }))
})

test.each([
  ['LEARNER', '/progress', '/progress'],
  ['LEARNER', '/admin/questions', '/'],
  ['LEARNER', '/nowhere', '/'],
  ['LEARNER', '/login', '/'],
  ['LEARNER', 'https://example.com/progress', '/'],
  ['LEARNER', '//example.com/progress', '/'],
  ['CONTENT_ADMIN', '/admin/questions?page=1', '/admin/questions'],
  ['CONTENT_ADMIN', '/progress', '/admin/questions'],
])('[#168] %s가 %s에서 돌아오면 %s로 간다', async (role, from, to) => {
  logInAs({ role })
  const { router } = open('/login', { from, accountId: 1 })
  await press('다시 시도')
  await vi.waitFor(() => expect(router.state.location.pathname).toBe(to))
})

test('[#188 U5] 목표를 정하지 않은 학습자의 첫 화면은 목표 설정이다', async () => {
  logInAs({ goal: null })
  open('/login')
  await press('다시 시도')
  expect(await screen.findByRole('heading', { name: '목표 설정' })).toBeTruthy()
})

test('[API명세서 1-6] LOGIN_FAILED와 다른 오류는 로그인 화면으로 보내지 않는다', async () => {
  const loggedIn = intercept
  intercept = (path) => (path === '/api/me/progress' ? reply(401, 'LOGIN_FAILED') : loggedIn(path))
  const { router, navigate } = open('/progress')
  await screen.findAllByRole('alert')
  expect(navigate).not.toHaveBeenCalled()
  expect(router.state.location.pathname).toBe('/progress')
})

test('[화면설계 4장] 로그인을 확인하다 끊기면 알리고 다시 누를 수 있다', async () => {
  intercept = () => reply(500, 'INTERNAL_ERROR')
  open('/login')
  await press('다시 시도')
  expect((await screen.findByRole('alert')).textContent).toBe('확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '다시 시도' }).disabled).toBe(false)
})
