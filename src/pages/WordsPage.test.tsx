import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { submitWord } from '@/features/learning/api'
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
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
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
