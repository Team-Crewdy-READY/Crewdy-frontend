import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { StudySet } from '@/features/learning/types'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { StudyPage } from './StudyPage'

const realFetch = globalThis.fetch
beforeEach(async () => {
  // 답은 메모리에 남으므로 테스트마다 새로 연다
  vi.resetModules()
  const { installMockServer } = await import('@/mocks/server')
  installMockServer(0)
})
beforeAll(() => {
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

function open(queryClient = newClient()) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>홈</h1> },
      { path: '/study', element: <StudyPage /> },
      { path: '/study/result', element: <h1>오늘 결과</h1> },
    ],
    { initialEntries: ['/study'] },
  )
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

const pick = async (name: string) => fireEvent.click(await screen.findByRole('radio', { name }))
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const failNextAnswer = (response: () => Promise<Response>) => {
  const mockFetch = globalThis.fetch
  let failed = false
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    if (failed || !String(input).endsWith('/answer')) return mockFetch(input, init)
    failed = true
    return response()
  })
}

// 첫 문제(Q008)의 정답은 D, A는 함정 보기다 (가상데이터 2장)
test('[FR-LRN-002] 골라야 확인할 수 있고, 채점한 뒤에만 정답·해설·유형이 보인다', async () => {
  open()
  await screen.findByRole('radio', { name: '모르겠어요' })
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '정답 확인' }).disabled).toBe(true)
  for (const hidden of [/정답이에요|아쉬워요/, '해설', '해석', /^유형/, '왜 답이 아닐까요?', '문제 오류 알리기', '다음 문제']) {
    expect(screen.queryByText(hidden), String(hidden)).toBeNull()
  }

  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  const heading = await screen.findByRole('heading', { name: '아쉬워요 · 함정 보기' })
  expect(document.activeElement).toBe(heading)
  expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
    expect.stringMatching(/^A.*내가 고른 답$/), expect.stringMatching(/^B/), expect.stringMatching(/^C/), expect.stringMatching(/^D.*정답$/),
  ])
  for (const shown of ['해설', '해석', '유형 · 시제', '왜 답이 아닐까요?', '다음 복습일 1월 14일']) expect(screen.getByText(shown)).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(1)

  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
  expect(screen.queryByText('해설')).toBeNull()
})

test('[FR-ETC-002·003] 모르겠어요는 원인 없이 틀림이고, 오류를 알리면 접수됐다고 보인다', async () => {
  open()
  await pick('모르겠어요')
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '아쉬워요' })).toBeTruthy()
  expect(screen.getByText('모르겠어요 · 내가 고른 답')).toBeTruthy()
  press('문제 오류 알리기')
  const send = () => screen.getByRole<HTMLButtonElement>('button', { name: '알리기' })
  expect(send().disabled).toBe(true)
  // 취소하면 고른 이유를 남기지 않는다
  fireEvent.click(screen.getByRole('radio', { name: '오타' }))
  press('취소')
  expect(screen.queryByRole('dialog')).toBeNull()
  press('문제 오류 알리기')
  expect(send().disabled).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: '오타' }))
  fireEvent.click(send())
  expect(document.activeElement?.textContent).toBe('접수됐어요')
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('[화면설계 3-3] 푸는 동안 나가도 낸 답이 남는다고 알린다', async () => {
  open()
  expect(await screen.findByText('나가도 낸 답은 남아요')).toBeTruthy()
})

test('[화면설계 3-3] 풀 문제가 없으면 나가기 안내도 없다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  startScenario('empty')
  open()
  expect(await screen.findByText('오늘 풀 새 문제가 없어요')).toBeTruthy()
  expect(screen.queryByText('나가도 낸 답은 남아요')).toBeNull()
})

test('[화면설계 3-3] 답이 전해지지 않으면 고른 답을 남기고 다시 보낸다', async () => {
  open()
  await pick('모르겠어요')
  failNextAnswer(() => Promise.reject(new TypeError('offline')))
  press('정답 확인')
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole<HTMLInputElement>('radio', { name: /모르겠어요/ }).checked).toBe(true)
  press('다시 보내기')
  expect(await screen.findByRole('heading', { name: '아쉬워요' })).toBeTruthy()
})

test('[API명세서 1-6] 답은 저장됐는데 응답만 끊기면, 다른 답을 보내도 그 문제에 처음 낸 답의 채점을 보인다', async () => {
  open()
  // 앞 문제를 먼저 푼다. 앞 문제의 채점을 대신 보이면 안 된다
  await screen.findByRole('radio', { name: '모르겠어요' })
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  fireEvent.click(await screen.findByRole('button', { name: '다음 문제' }))
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  failNextAnswer(async () => {
    await mockFetch('/api/study/items/1002/answer', { method: 'POST', body: JSON.stringify({ choice: 'DONT_KNOW', elapsedMs: null }) })
    throw new TypeError('offline')
  })
  press('정답 확인')
  await screen.findByRole('alert')
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('다시 보내기')
  expect(await screen.findByText('모르겠어요 · 내가 고른 답')).toBeTruthy()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 3' })).toBeTruthy()
})

test('[D-061] 풀던 도중 23:45가 되면 종료 알림이 보이고, 고른 답이 남는다', async () => {
  sessionStorage.clear()
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2027-01-13T23:44:59+09:00'))
  open()
  await pick('모르겠어요')
  expect(screen.queryByRole('status')).toBeNull()
  clock.mockReturnValue(Date.parse('2027-01-13T23:45:00+09:00'))
  expect((await screen.findByRole('status', {}, { timeout: 3000 })).textContent).toBe('15분 뒤 오늘 기록이 종료돼요')
  expect(screen.getByRole('radio', { checked: true, name: /모르겠어요/ })).toBeTruthy()
  press('종료 알림 닫기')
  expect(screen.queryByRole('status')).toBeNull()
  clock.mockRestore()
})

test('[D-054] 날짜가 바뀌면 알리고 오늘의 학습을 연다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  open()
  await pick('모르겠어요')
  failNextAnswer(async () => {
    startScenario('nextday')
    return Response.json({ code: 'SET_CLOSED', message: '', fields: [] }, { status: 409 })
  })
  press('정답 확인')
  expect(await screen.findByText('날짜가 바뀌었어요')).toBeTruthy()
  press('오늘의 학습 열기')
  expect(await screen.findByRole('button', { name: '정답 확인' })).toBeTruthy()
})

test('[화면설계 2-2] 나갔다 오면 이어서 풀고, 마지막 문제 다음은 오늘 결과다', async () => {
  const router = open()
  for (let number = 1; number <= 20; number++) {
    await screen.findByRole('region', { name: `문제 ${number}` })
    await pick('모르겠어요')
    press('정답 확인')
    await screen.findByRole('heading', { name: '아쉬워요' })
    if (number === 3) {
      press('나가기')
      await screen.findByRole('heading', { name: '홈' })
      await router.navigate('/study')
    } else press('다음 문제')
  }
  expect(await screen.findByRole('heading', { name: '오늘 결과' })).toBeTruthy()
})

test('[D03] 화면을 벗어난 시간은 푼 시간에 넣지 않는다', async () => {
  let now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const passTime = (ms: number, hide: boolean) => {
    now += ms
    hidden.mockReturnValue(hide)
    fireEvent(document, new Event('visibilitychange'))
  }
  open()
  await pick('모르겠어요')
  passTime(5_000, true)
  passTime(60_000, false)
  now += 3_000
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  press('정답 확인')
  await screen.findByRole('heading', { name: '아쉬워요' })
  const [, init] = fetchSpy.mock.calls.find(([input]) => String(input).endsWith('/answer'))!
  expect(JSON.parse(String(init!.body)).elapsedMs).toBe(8_000)
})

const solvedCount = async () => {
  const set: StudySet = await (await fetch('/api/study/today', { method: 'POST' })).json()
  return set.items.filter(({ result }) => result).length
}

test.each([
  ['서버에 닿기 전에', 0],
  ['저장한 뒤 응답만', 1],
])('[API예시 T11] %s 끊겨도 같은 답을 다시 보내면 한 번만 세고, 새로고침해도 다음 문제부터다', async (_, savedCount) => {
  open()
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  const sent: unknown[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (!String(input).endsWith('/answer')) return mockFetch(input, init)
    sent.push(JSON.parse(String(init!.body)).choice)
    if (sent.length > 1) return mockFetch(input, init)
    if (savedCount) await mockFetch(input, init)
    throw new TypeError('offline')
  })
  press('정답 확인')
  expect((await screen.findByRole('alert')).textContent).toBe('답이 전해지지 않았어요. 고른 답은 그대로 있어요.')
  expect(screen.queryByText('해설')).toBeNull()
  expect(await solvedCount()).toBe(savedCount)
  press('다시 보내기')
  await screen.findByRole('heading', { name: '아쉬워요' })
  expect(sent).toEqual(['DONT_KNOW', 'DONT_KNOW'])
  expect(await solvedCount()).toBe(1)

  // 새로고침: 앱이 들고 있던 것이 모두 사라진다
  cleanup()
  open()
  expect(await screen.findByRole('region', { name: '문제 2' })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(1)
})

/** L2가 앞의 다섯 문제를 풀고 여섯째(Q022, 정답 C)를 연다. 답을 낸 바로 뒤에 자정이 지난다 (검증시나리오 4장) */
async function answerAtMidnight({ solved = 5, lost = false } = {}) {
  const { startScenario } = await import('@/mocks/scenarios')
  const { solve } = await import('@/mocks/study')
  startScenario('l2')
  solve(solved)
  open()
  await screen.findByRole('region', { name: `문제 ${solved + 1}` })
  fireEvent.click(screen.getAllByRole('radio')[2]!)
  const mockFetch = globalThis.fetch
  let isLost = lost
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const response = await mockFetch(input, init)
    if (!String(input).endsWith('/answer')) return response
    if (isLost) {
      isLost = false
      throw new TypeError('offline')
    }
    startScenario('nextday')
    return response
  })
  press('정답 확인')
}

test('[API예시 T12] 자정 전에 저장된 답을 자정 뒤에 다시 보내면 처음 채점을 보이고, 그다음에 오늘의 학습을 연다', async () => {
  await answerAtMidnight({ lost: true })
  await screen.findByRole('alert')
  press('다시 보내기')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
  expect(screen.getByRole('region', { name: '문제 6' })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(6)
  press('다음 문제')
  expect(screen.getByText('날짜가 바뀌었어요')).toBeTruthy()
  press('오늘의 학습 열기')
  expect(screen.getByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').max).toBe(18)
})

test('[D-054] 마지막 답을 낸 바로 뒤에 자정이 지나도 채점을 보인 다음 오늘의 학습을 연다', async () => {
  await answerAtMidnight({ solved: 19 })
  expect(await screen.findByRole('heading', { name: /정답이에요|아쉬워요/ })).toBeTruthy()
  press('다음 문제')
  expect(screen.getByText('날짜가 바뀌었어요')).toBeTruthy()
})

test('[API예시 T12] 자정이 지나 새 답을 내면 저장하지 않고 알린 뒤 01-14의 세트를 연다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  startScenario('closed')
  open()
  await screen.findByRole('region', { name: '문제 7' })
  await pick('모르겠어요')
  press('정답 확인')
  expect(await screen.findByText('날짜가 바뀌었어요')).toBeTruthy()
  expect(screen.queryByText('해설')).toBeNull()
  press('오늘의 학습 열기')
  expect(screen.getByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(await solvedCount()).toBe(0)
})

test('[#164] 자정 전에 낸 답과 다른 답을 자정 뒤에 보내면 날짜가 바뀌었다고 알린다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  open()
  await pick('모르겠어요')
  failNextAnswer(async () => {
    startScenario('nextday')
    return Response.json({ code: 'ALREADY_ANSWERED', message: '', fields: [] }, { status: 409 })
  })
  press('정답 확인')
  expect(await screen.findByText('날짜가 바뀌었어요')).toBeTruthy()
})

test('[API예시 T13] 열어 둔 문제가 숨겨졌으면 빠졌다고 알리고 다음 문제로 간다', async () => {
  open()
  const sentence = (await screen.findByRole('heading', { level: 2 })).textContent
  await pick('모르겠어요')
  // 남은 문제의 번호는 그대로다. 가짜 서버의 세트를 줄이면 번호가 다시 매겨져 응답에서 뺀다
  const mockFetch = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (String(input).endsWith('/answer')) return Response.json({ code: 'QUESTION_HIDDEN', message: '', fields: [] }, { status: 409 })
    const response = await mockFetch(input, init)
    if (!String(input).endsWith('/study/today')) return response
    const set: StudySet = await response.json()
    return Response.json({ ...set, items: set.items.slice(1) })
  })
  press('정답 확인')
  expect(await screen.findByText('빠진 문제예요')).toBeTruthy()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(sentence)
  expect(screen.getByRole<HTMLProgressElement>('progressbar').max).toBe(19)
  expect(screen.queryByRole('radio', { checked: true })).toBeNull()
})

test('[#164] 답을 내기 전에 부른 세트가 늦게 와도 채점한 상태를 덮지 않는다', async () => {
  const queryClient = newClient()
  open(queryClient)
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  let release = () => {}
  vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async (input, init) => {
    const old = await mockFetch(input, init)
    await new Promise<void>((resolve) => { release = resolve })
    return old
  })
  void queryClient.invalidateQueries({ queryKey: ['study', 'today'] })
  press('정답 확인')
  await screen.findByRole('heading', { name: '아쉬워요' })
  const solved = () => expect(queryClient.getQueryData<StudySet>(['study', 'today'])!.items[0]!.result).not.toBeNull()
  await vi.waitFor(solved)
  release()
  await new Promise((resolve) => setTimeout(resolve, 20))
  solved()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(1)
})

test('[API예시 T12] 다시 보내기 전에 다음 날의 세트가 와도 풀던 문제와 고른 답이 남고, 다시 보내면 그 문제의 채점을 보인다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  const { solve } = await import('@/mocks/study')
  startScenario('l2')
  solve(5)
  const queryClient = newClient()
  open(queryClient)
  await screen.findByRole('region', { name: '문제 6' })
  fireEvent.click(screen.getAllByRole('radio')[2]!)
  const mockFetch = globalThis.fetch
  let saved: Response | null = null
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (!String(input).endsWith('/answer')) return mockFetch(input, init)
    if (saved) return saved
    saved = await mockFetch(input, init)
    throw new TypeError('offline')
  })
  press('정답 확인')
  await screen.findByRole('alert')
  startScenario('nextday')
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: ['study', 'today'] })
    // 새 세트로 화면을 다시 그릴 때까지 기다린다
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
  expect(queryClient.getQueryData<StudySet>(['study', 'today'])!.date).toBe('2027-01-14')
  expect(screen.getByRole('region', { name: '문제 6' })).toBeTruthy()
  expect(screen.getAllByRole<HTMLInputElement>('radio')[2]!.checked).toBe(true)
  press('다시 보내기')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
  expect(screen.getByRole('region', { name: '문제 6' })).toBeTruthy()
})

test('[화면설계 2-2] 마지막 남은 문제가 숨겨졌으면 알린 뒤 오늘 결과로 간다', async () => {
  const { solve, todaySet } = await import('@/mocks/study')
  solve(19)
  open()
  await pick('모르겠어요')
  failNextAnswer(async () => {
    todaySet.questionIds = todaySet.questionIds.slice(0, 19)
    return Response.json({ code: 'QUESTION_HIDDEN', message: '', fields: [] }, { status: 409 })
  })
  press('정답 확인')
  expect(await screen.findByText('빠진 문제예요')).toBeTruthy()
  press('다음 문제')
  expect(await screen.findByRole('heading', { name: '오늘 결과' })).toBeTruthy()
})

test('[API명세서 1-6] 이미 낸 답을 다시 불러오다가 끊겨도 [다시 보내기]로 처음 채점을 본다', async () => {
  open()
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  await mockFetch('/api/study/items/1001/answer', { method: 'POST', body: JSON.stringify({ choice: 'A', elapsedMs: null }) })
  let offline = true
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) =>
    offline && String(input).endsWith('/today') ? Promise.reject(new TypeError('offline')) : mockFetch(input, init),
  )
  press('정답 확인')
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText('해설')).toBeNull()
  offline = false
  press('다시 보내기')
  expect((await screen.findAllByRole('listitem'))[0]!.textContent).toMatch(/^A.*내가 고른 답$/)
})

test('[API명세서 1-6] 날짜가 바뀐 뒤 새 세트를 못 받으면 어제 문제 대신 오류를 보이고, 다시 시도하면 연다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  startScenario('closed')
  open()
  await screen.findByRole('region', { name: '문제 7' })
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  let offline = true
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) =>
    offline && String(input).endsWith('/study/today') ? Promise.reject(new TypeError('offline')) : mockFetch(input, init),
  )
  press('정답 확인')
  await screen.findByText('날짜가 바뀌었어요')
  press('오늘의 학습 열기')
  expect((await screen.findByRole('alert')).textContent).toContain('불러오지 못했어요')
  expect(screen.queryByRole('radio')).toBeNull()
  offline = false
  press('다시 시도')
  expect(await screen.findByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').max).toBe(18)
})

test('[API명세서 1-6] 날짜가 바뀐 뒤 새 세트를 못 받았어도 [오늘의 학습 열기]를 누르면 다시 부른다', async () => {
  const { startScenario } = await import('@/mocks/scenarios')
  startScenario('closed')
  open()
  await screen.findByRole('region', { name: '문제 7' })
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  let offline = true
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) =>
    offline && String(input).endsWith('/study/today') ? Promise.reject(new TypeError('offline')) : mockFetch(input, init),
  )
  press('정답 확인')
  await screen.findByText('날짜가 바뀌었어요')
  offline = false
  press('오늘의 학습 열기')
  expect(await screen.findByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').max).toBe(18)
})

test('[화면설계 2-2] 세트를 다시 못 불러와도 [다음 문제]는 빠진 문제를 바로 이어서 열지 않고, 이미 푼 문제는 다시 열지 않는다', async () => {
  open()
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  let hidden = true
  vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    if (String(input).endsWith('/study/today')) return Promise.reject(new TypeError('offline'))
    if (!hidden) return mockFetch(input, init)
    hidden = false
    return Promise.resolve(Response.json({ code: 'QUESTION_HIDDEN', message: '', fields: [] }, { status: 409 }))
  })
  press('정답 확인')
  await screen.findByText('빠진 문제예요')
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
  for (const next of ['문제 1', '문제 3', '문제 4']) {
    await pick('모르겠어요')
    press('정답 확인')
    fireEvent.click(await screen.findByRole('button', { name: '다음 문제' }))
    expect(screen.getByRole('region', { name: next })).toBeTruthy()
  }
})

test('[#164] 답을 보내다가 나가서 같은 문제를 다시 연 뒤 채점이 늦게 와도, 고르던 답을 두고 머물며 처음 낸 답의 채점을 보인다', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  open(queryClient)
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  let arrive = () => {}
  const late = new Promise<void>((resolve) => { arrive = resolve })
  let sent = 0
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (String(input).endsWith('/answer') && ++sent === 1) await late
    return mockFetch(input, init)
  })
  press('정답 확인')
  cleanup()
  open(queryClient)
  await screen.findByRole('region', { name: '문제 1' })
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  await act(async () => {
    arrive()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
  expect(queryClient.getQueryData<StudySet>(['study', 'today'])!.items[0]!.result).toBeTruthy()
  expect(screen.getByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.getAllByRole<HTMLInputElement>('radio')[0]!.checked).toBe(true)
  press('정답 확인')
  expect(await screen.findByText('모르겠어요 · 내가 고른 답')).toBeTruthy()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
})
