import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { openTodayWords, submitWord } from '@/features/learning/api'
import { startScenario } from '@/mocks/scenarios'
import { installMockServer } from '@/mocks/server'
import { WordsPage } from './WordsPage'

const realFetch = globalThis.fetch
beforeEach(() => {
  installMockServer(0)
  startScenario('l2')
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={createMemoryRouter([{ path: '/', element: <WordsPage /> }])} />
    </QueryClientProvider>,
  )
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
/** 주소가 path로 끝나는 응답만 바꾼다 */
function replace(path: string, change: (body: never) => Response) {
  const mockFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const response = await mockFetch(input, init)
    return String(input).split('?')[0]!.endsWith(path) ? change((await response.json()) as never) : response
  }
}

test('[FR-LRN-007] 카드를 넘기며 단어, 뜻, 예문, 예문 뜻을 본다', async () => {
  open()
  expect(await screen.findByRole('heading', { name: 'invoice' })).toBeTruthy()
  for (const text of ['1 / 20', '청구서', 'Please send the invoice by email.', '청구서를 이메일로 보내 주세요.']) expect(screen.getByText(text)).toBeTruthy()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '이전' }).disabled).toBe(true)
  press('다음')
  expect(screen.getByRole('heading', { name: 'deadline' })).toBeTruthy()
  expect(screen.getByText('2 / 20')).toBeTruthy()
})

test('[화면설계 3-6] 예문이 없으면 그 칸을 숨긴다', async () => {
  replace('/api/words', ({ items, ...rest }: { items: object[] }) =>
    Response.json({ ...rest, items: items.map((item) => ({ ...item, example: null, exampleMeaning: null })) }),
  )
  open()
  expect(await screen.findByRole('heading', { name: 'invoice' })).toBeTruthy()
  expect(screen.queryByText('예문')).toBeNull()
})

test('[FR-LRN-008] 풀기 전에는 뜻 네 개만 보이고, 채점하면 정답·예문·다음 복습일이 보이고, 나갔다 와서 끝까지 풀면 결과가 보인다', async () => {
  open()
  await screen.findByText('1 / 20')
  press('뜻 고르기 10개 시작')
  expect(screen.getByRole('heading', { name: 'warehouse' })).toBeTruthy()
  expect(screen.getAllByRole('radio')).toHaveLength(4)
  expect(screen.queryByText('예문')).toBeNull()
  expect(screen.queryByText(/모르겠어요|정답$/)).toBeNull()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '정답 확인' }).disabled).toBe(true)

  // warehouse의 정답은 D이고 복습 단어라 맞히면 3일 뒤다
  fireEvent.click(screen.getByRole('radio', { name: /창고/ }))
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
  expect(screen.getByText('다음 복습일 1월 16일')).toBeTruthy()
  expect(screen.getByText('The boxes are stored in the warehouse.')).toBeTruthy()
  press('나가기')
  expect(screen.getByRole('heading', { name: '어휘' })).toBeTruthy()
  press('이어 풀기')
  expect(screen.getByRole('heading', { name: 'postpone' })).toBeTruthy()
  expect(screen.getByText('1 / 10')).toBeTruthy()

  for (let left = 9; left > 0; left--) {
    // 두 번째 보기가 정답인 단어는 affordable, shipment 둘이다
    fireEvent.click(screen.getAllByRole('radio')[1]!)
    press('정답 확인')
    fireEvent.click(await screen.findByRole('button', { name: left === 1 ? '결과 보기' : '다음 단어' }))
  }
  expect(screen.getByRole('heading', { name: '어휘 결과' })).toBeTruthy()
  expect(screen.getByText('3')).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(7)
  expect(screen.getByText('postpone')).toBeTruthy()
  expect(screen.getByRole('button', { name: '홈으로' })).toBeTruthy()
})

test('[API명세서 1-6] 답은 저장됐는데 응답만 끊기면, 다른 답을 보냈을 때 처음 낸 답의 채점을 보인다', async () => {
  open()
  await screen.findByText('1 / 20')
  press('뜻 고르기 10개 시작')
  await submitWord({ itemId: 201, choice: 'A', elapsedMs: null })
  fireEvent.click(screen.getByRole('radio', { name: /창고/ }))
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '아쉬워요' })).toBeTruthy()
  expect(screen.getByText('내가 고른 답')).toBeTruthy()
})

test('답이 전해지지 않으면 고른 답을 남기고 다시 보낸다', async () => {
  open()
  await screen.findByText('1 / 20')
  press('뜻 고르기 10개 시작')
  const mockFetch = globalThis.fetch
  globalThis.fetch = () => Promise.reject(new TypeError('끊김'))
  fireEvent.click(screen.getByRole('radio', { name: /창고/ }))
  press('정답 확인')
  expect(await screen.findByText(/답이 전해지지 않았어요/)).toBeTruthy()
  globalThis.fetch = mockFetch
  press('다시 보내기')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
})

test('[화면설계 3-6, 4장] 단어가 없으면 홈으로 보내고, 불러오지 못하면 다시 시도한다', async () => {
  const mockFetch = globalThis.fetch
  replace('/api/words/today', (body: object) => Response.json({ ...body, items: [] }))
  open()
  expect(await screen.findByText('오늘 풀 단어가 없어요')).toBeTruthy()
  expect(screen.queryByText('1 / 20')).toBeNull()
  expect(screen.getByRole('button', { name: '홈으로' })).toBeTruthy()
  cleanup()

  globalThis.fetch = mockFetch
  replace('/api/words', () => Response.json({ code: 'INTERNAL_ERROR' }, { status: 500 }))
  open()
  expect(await screen.findByText('단어 목록을 읽는 중 문제가 생겼어요.')).toBeTruthy()
  globalThis.fetch = mockFetch
  press('다시 시도')
  expect(await screen.findByText('1 / 20')).toBeTruthy()
})

/** 첫 단어의 답을 보내는 사이에 세트가 바뀐다 */
async function answerWhile(code: string, change: () => void) {
  open()
  await screen.findByText('1 / 20')
  press(/^뜻 고르기|^이어 풀기/)
  const mockFetch = globalThis.fetch
  const sent: string[] = []
  globalThis.fetch = async (input, init) => {
    sent.push(String(input))
    if (!String(input).endsWith('/answer')) return mockFetch(input, init)
    change()
    return Response.json({ code, message: '', fields: [] }, { status: 409 })
  }
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  return sent
}

test('[API명세서 1-6] 어휘: 날짜가 바뀌었으면 알리고 오늘 단어의 카드부터 보인다', async () => {
  const sent = await answerWhile('SET_CLOSED', () => startScenario('nextday'))
  expect(await screen.findByText('날짜가 바뀌었어요')).toBeTruthy()
  expect(screen.queryByRole('radio')).toBeNull()
  press('오늘의 단어 열기')
  expect(await screen.findByRole('heading', { name: '어휘' })).toBeTruthy()
  // 새날의 단어는 오늘 세트를 연 다음에 부른다 (API명세서 7-2)
  expect(sent.slice(1, 3)).toEqual(['/api/study/today', '/api/words/today'])
  const { items } = await openTodayWords()
  press(/^뜻 고르기/)
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(items[0]!.word)
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(0)
})

test('[API명세서 1-6] 어휘: 열어 둔 단어가 숨겨졌으면 빠졌다고 알리고 다음 단어로 간다', async () => {
  await answerWhile('QUESTION_HIDDEN', () => {
    replace('/api/words/today', (body: { items: object[] }) => Response.json({ ...body, items: body.items.slice(1) }))
  })
  expect(await screen.findByText('빠진 단어예요')).toBeTruthy()
  press('다음 단어')
  expect(screen.getByRole('heading', { name: 'postpone' })).toBeTruthy()
})

test('[#164] 어휘: 마지막 남은 단어가 숨겨졌으면 알린 뒤 결과로 간다', async () => {
  for (const { itemId } of (await openTodayWords()).items.slice(0, 9)) await submitWord({ itemId, choice: 'A', elapsedMs: null })
  await answerWhile('QUESTION_HIDDEN', () => {
    replace('/api/words/today', (body: { items: object[] }) => Response.json({ ...body, items: body.items.slice(0, 9) }))
  })
  expect(await screen.findByText('빠진 단어예요')).toBeTruthy()
  press('다음 단어')
  expect(screen.getByRole('heading', { name: '어휘 결과' })).toBeTruthy()
  expect(screen.getByText('/ 9개', { exact: false })).toBeTruthy()
})

test.each(['200', 'ALREADY_ANSWERED', 'SET_CLOSED'])('[API명세서 7-2] 어휘: %s를 받으면 오늘 세트가 온 뒤에 단어를 부른다', async (code) => {
  open()
  await screen.findByText('1 / 20')
  press(/^뜻 고르기/)
  const mockFetch = globalThis.fetch
  const sent: string[] = []
  let release = () => {}
  globalThis.fetch = async (input, init) => {
    sent.push(String(input))
    if (String(input).endsWith('/answer') && code !== '200') return Response.json({ code, message: '', fields: [] }, { status: 409 })
    if (String(input).endsWith('/study/today')) await new Promise<void>((resolve) => { release = resolve })
    return mockFetch(input, init)
  }
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  await vi.waitFor(() => expect(sent).toContain('/api/study/today'))
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(sent).not.toContain('/api/words/today')
  release()
  await vi.waitFor(() => expect(sent).toContain('/api/words/today'))
})

test('[API명세서 1-6] 어휘: 날짜가 바뀐 뒤 새 단어를 못 받으면 어제 단어 대신 오류를 보이고, 다시 시도하면 연다', async () => {
  let offline = false
  const mockFetch = globalThis.fetch
  globalThis.fetch = (input, init) => (offline && String(input).endsWith('/study/today') ? Promise.reject(new TypeError('offline')) : mockFetch(input, init))
  await answerWhile('SET_CLOSED', () => {
    offline = true
    startScenario('nextday')
  })
  await screen.findByText('날짜가 바뀌었어요')
  press('오늘의 단어 열기')
  expect(await screen.findByText('단어 목록을 읽는 중 문제가 생겼어요.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /^뜻 고르기|^이어 풀기/ })).toBeNull()
  offline = false
  press('다시 시도')
  expect(await screen.findByRole('button', { name: /^뜻 고르기/ })).toBeTruthy()
})

test('[화면설계 3-6] 어휘: 마지막 답을 낸 뒤 새로 부르지 못해도 결과에 그 단어가 들어간다', async () => {
  for (const { itemId } of (await openTodayWords()).items.slice(0, 9)) await submitWord({ itemId, choice: 'A', elapsedMs: null })
  open()
  await screen.findByText('1 / 20')
  press(/^이어 풀기/)
  const word = screen.getByRole('heading', { level: 2 }).textContent!
  const mockFetch = globalThis.fetch
  globalThis.fetch = (input, init) => (String(input).endsWith('/study/today') ? Promise.reject(new TypeError('offline')) : mockFetch(input, init))
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '아쉬워요' })).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: '결과 보기' }))
  expect(await screen.findByRole('heading', { name: '어휘 결과' })).toBeTruthy()
  expect(screen.getByText(word)).toBeTruthy()
})

test.each([
  ['다음 단어로 갔으면 지금 단어를 바꾸지 않는다', true],
  ['그 단어를 다시 열었으면 빠졌다고 알린다', false],
])('[#164] 어휘: 보내다가 나간 단어가 빠졌다는 응답이 늦게 왔을 때, %s', async (_, answered) => {
  open()
  await screen.findByText('1 / 20')
  const mockFetch = globalThis.fetch
  let arrive = () => {}
  const late = new Promise<void>((resolve) => { arrive = resolve })
  let sent = 0
  globalThis.fetch = async (input, init) => {
    if (!String(input).endsWith('/answer') || ++sent > 1) return mockFetch(input, init)
    await late
    replace('/api/words/today', (body: { items: object[] }) => Response.json({ ...body, items: body.items.slice(1) }))
    return Response.json({ code: 'QUESTION_HIDDEN', message: '', fields: [] }, { status: 409 })
  }
  press('뜻 고르기 10개 시작')
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  press('나가기')
  press('뜻 고르기 10개 시작')
  if (answered) {
    fireEvent.click(screen.getAllByRole('radio')[0]!)
    press('정답 확인')
    fireEvent.click(await screen.findByRole('button', { name: '다음 단어' }))
  }

  await act(async () => {
    arrive()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })

  expect(screen.queryByText('빠진 단어예요') === null).toBe(answered)
  // 빠진 단어의 바로 다음 단어를 건너뛰지 않는다
  if (!answered) press('다음 단어')
  expect(screen.getByRole('heading', { name: 'postpone' })).toBeTruthy()
})

test('[#164] 어휘: 보내다가 나가서 같은 단어를 다시 연 뒤 채점이 늦게 와도, 고르던 답을 두고 머물며 처음 낸 답의 채점을 보인다', async () => {
  open()
  await screen.findByText('1 / 20')
  const mockFetch = globalThis.fetch
  let arrive = () => {}
  const late = new Promise<void>((resolve) => { arrive = resolve })
  let sent = 0
  globalThis.fetch = async (input, init) => {
    if (String(input).endsWith('/answer') && ++sent === 1) await late
    return mockFetch(input, init)
  }
  press('뜻 고르기 10개 시작')
  fireEvent.click(screen.getByRole('radio', { name: /창고/ }))
  press('정답 확인')
  press('나가기')
  press('뜻 고르기 10개 시작')
  const wrong = screen.getAllByRole<HTMLInputElement>('radio')[0]!
  fireEvent.click(wrong)
  await act(async () => {
    arrive()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
  expect(screen.getByRole('heading', { name: 'warehouse' })).toBeTruthy()
  expect(screen.getAllByRole<HTMLInputElement>('radio')[0]!.checked).toBe(true)
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
  press('다음 단어')
  expect(screen.getByRole('heading', { name: 'postpone' })).toBeTruthy()
})
