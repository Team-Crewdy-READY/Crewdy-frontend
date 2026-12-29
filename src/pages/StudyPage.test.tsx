import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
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

function open() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>홈</h1> },
      { path: '/study', element: <StudyPage /> },
      { path: '/study/result', element: <h1>오늘 결과</h1> },
    ],
    { initialEntries: ['/study'] },
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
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

test('[API명세서 1-6] 답은 저장됐는데 응답만 끊기면, 다른 답을 보내도 처음 낸 답의 채점을 보인다', async () => {
  open()
  await pick('모르겠어요')
  const mockFetch = globalThis.fetch
  failNextAnswer(async () => {
    await mockFetch('/api/study/items/1001/answer', { method: 'POST', body: JSON.stringify({ choice: 'DONT_KNOW', elapsedMs: null }) })
    throw new TypeError('offline')
  })
  press('정답 확인')
  await screen.findByRole('alert')
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('다시 보내기')
  expect(await screen.findByText('모르겠어요 · 내가 고른 답')).toBeTruthy()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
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
  open()
  await pick('모르겠어요')
  failNextAnswer(() => Promise.resolve(Response.json({ code: 'SET_CLOSED', message: '', fields: [] }, { status: 409 })))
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
