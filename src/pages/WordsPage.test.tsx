import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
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

test('[화면설계 3-6, 4장] 단어가 없으면 홈으로 보내고, 불러오지 못하면 다시 시도한다', async () => {
  const mockFetch = globalThis.fetch
  replace('/api/words', (body: object) => Response.json({ ...body, items: [] }))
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
