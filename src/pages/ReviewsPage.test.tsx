import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { getTodayReviews, submitReview } from '@/features/learning/api'
import type { TodayReviews } from '@/features/learning/types'
import { ReviewsPage } from './ReviewsPage'

const realFetch = globalThis.fetch
beforeAll(() => {
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
})

async function start(state: 'skipped' | 'done' | 'l2') {
  // 답은 메모리에 남으므로 테스트마다 새로 연다
  vi.resetModules()
  globalThis.fetch = realFetch
  history.replaceState(null, '', `/?state=${state}`)
  const { installMockServer } = await import('@/mocks/server')
  installMockServer(0)
}

async function open(state: 'skipped' | 'done' | 'l2') {
  await start(state)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={createMemoryRouter([{ path: '/', element: <ReviewsPage /> }])} />
    </QueryClientProvider>,
  )
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
async function solve(choice: string) {
  fireEvent.click(screen.getByRole('radio', { name: choice }))
  press('정답 확인')
  return screen.findByRole('button', { name: '다음 문제' })
}

test('[API명세서 4-2] 같은 답은 처음 결과, 다른 답은 409, 회차가 다르면 409', async () => {
  await start('l2')
  const request = { reviewId: 20103, round: 2, choice: 'B', elapsedMs: 9800 } as const
  const first = await submitReview(request)
  expect(first).toMatchObject({ answerId: 200103, correct: true, cause: null, nextReviewDate: '2027-01-20' })
  expect(await submitReview(request)).toEqual(first)
  await expect(submitReview({ ...request, choice: 'A' })).rejects.toMatchObject({ code: 'ALREADY_ANSWERED' })
  await expect(submitReview({ ...request, round: 1 })).rejects.toMatchObject({ code: 'REVIEW_ROUND_MISMATCH' })
  // 낸 복습은 빠지고 나머지 수는 그대로다. 시작 상태를 바꾸면 낸 답도 지워진다
  const left = await getTodayReviews()
  expect([left.items.length, left.restCount]).toEqual([4, 14])
  const { startScenario } = await import('@/mocks/scenarios')
  startScenario('l2')
  expect((await getTodayReviews()).items).toHaveLength(5)
})

test('[FR-LRN-006] 다섯 개를 풀면 다음 복습일이 보이고, 나갔다 오면 남은 수가 보이고, 다 풀면 마쳤다고 보인다', async () => {
  await open('l2')
  expect(await screen.findByText('5개')).toBeTruthy()
  expect(screen.getByText('나머지 14개는 다음에 나와요')).toBeTruthy()
  press('오늘 복습 다시 풀기')
  await solve('모르겠어요')
  expect(screen.getByRole('heading', { name: '아쉬워요' })).toBeTruthy()
  expect(screen.getByText('다음 복습일 1월 14일')).toBeTruthy()
  expect(screen.getByRole('button', { name: '문제 오류 알리기' })).toBeTruthy()
  press('다음 문제')
  // 두 번째는 Q007의 본문이고 정답은 B다
  fireEvent.click(screen.getAllByRole('radio')[1]!)
  press('정답 확인')
  expect(await screen.findByRole('heading', { name: '정답이에요' })).toBeTruthy()
  expect(screen.getByText('다음 복습일 1월 16일')).toBeTruthy()
  press('나가기')
  expect(await screen.findByText('3개')).toBeTruthy()
  press('오늘 복습 다시 풀기')
  for (let i = 0; i < 3; i++) {
    await solve('모르겠어요')
    press('다음 문제')
  }
  expect(await screen.findByText('오늘 복습을 마쳤어요')).toBeTruthy()
})

test('[화면설계 3-5] 틀린 문제가 없는 것과 오늘 복습할 것이 없는 것을 나눈다', async () => {
  await open('skipped')
  expect(await screen.findByText('틀린 문제가 생기면 여기에 모여요')).toBeTruthy()
  cleanup()
  await open('done')
  expect(await screen.findByText('오늘 복습할 문제가 없어요')).toBeTruthy()
})

test('[API명세서 4-2] 마지막 단계까지 맞히면 모두 마쳤다고 보이고, 첫 풀이 번호가 없으면 오류 알리기를 숨긴다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  const mockFetch = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const response = await mockFetch(input, init)
    return String(input).endsWith('/answer') ? Response.json({ ...(await response.json()), answerId: null, correct: true, nextReviewDate: null }) : response
  })
  await solve('모르겠어요')
  expect(screen.getByText('복습을 모두 마쳤어요')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '문제 오류 알리기' })).toBeNull()
})

test('답을 보내는 동안 나가면 목록에 머문다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  press('정답 확인')
  press('나가기')
  expect(await screen.findByText('4개')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '나가기' })).toBeNull()
})

test('[API명세서 1-6] 답은 저장됐는데 응답만 끊기면, 다른 답을 보냈을 때 이미 냈다고 알리고 목록으로 간다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  await submitReview({ reviewId: 20130, round: 1, choice: 'DONT_KNOW', elapsedMs: null })
  fireEvent.click(screen.getAllByRole('radio')[0]!)
  press('정답 확인')
  expect(await screen.findByText(/이미 답을 냈거나 바뀐 문제예요/)).toBeTruthy()
  expect(await screen.findByText('4개')).toBeTruthy()
})

/** 지금 연 복습 문제를 숨긴다. 답은 409이고 새 목록에서도 빠진다 */
function hideCurrent(reviewId: number) {
  const mockFetch = globalThis.fetch
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (String(input).endsWith(`/${reviewId}/answer`)) return Response.json({ code: 'QUESTION_HIDDEN', message: '', fields: [] }, { status: 409 })
    const response = await mockFetch(input, init)
    if (!String(input).endsWith('/reviews/today')) return response
    const body: TodayReviews = await response.json()
    return Response.json({ ...body, restCount: 0, items: body.items.filter((item) => item.reviewId !== reviewId) })
  })
}

test('[API명세서 1-6] 열어 둔 복습 문제가 숨겨졌으면 빠졌다고 알리고 다음 문제로 간다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  const sentence = screen.getByRole('heading', { level: 2 }).textContent
  hideCurrent(20130)
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  press('정답 확인')
  expect(await screen.findByText('빠진 문제예요')).toBeTruthy()
  press('다음 문제')
  expect(screen.getByRole('region', { name: '문제 1' })).toBeTruthy()
  expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(sentence)
  expect(screen.getByRole<HTMLProgressElement>('progressbar').max).toBe(4)
  await solve('모르겠어요')
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(1)
})

test('[화면설계 2-2] 마지막 복습 문제가 숨겨져도 푼 것이 있으면 복습을 마쳤다고 보인다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  hideCurrent(20103)
  for (let i = 0; i < 4; i++) {
    await solve('모르겠어요')
    press('다음 문제')
  }
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  press('정답 확인')
  expect(await screen.findByText('빠진 문제예요')).toBeTruthy()
  press('다음 문제')
  expect(await screen.findByText('오늘 복습을 마쳤어요')).toBeTruthy()
})

test('[API명세서 1-6] 복습 문제가 숨겨졌을 때 나가면 새로 부른 목록을 보인다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  hideCurrent(20130)
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  press('정답 확인')
  await screen.findByText('빠진 문제예요')
  press('나가기')
  expect(await screen.findByText('4개')).toBeTruthy()
})

test('[API명세서 4-2] 회차가 바뀐 복습이면 빠졌다고 하지 않고 바뀌었다고 알린다', async () => {
  await open('l2')
  await screen.findByText('5개')
  press('오늘 복습 다시 풀기')
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async () => Response.json({ code: 'REVIEW_ROUND_MISMATCH', message: '', fields: [] }, { status: 409 }))
  press('정답 확인')
  expect(await screen.findByText(/이미 답을 냈거나 바뀐 문제예요/)).toBeTruthy()
})

test.each(['QUESTION_HIDDEN', 'ALREADY_ANSWERED', '200'])('[#164] 보내다가 나가서 다시 풀면, 앞 문제에 늦게 온 응답(%s)이 지금 문제와 고른 답을 바꾸지 않는다', async (code) => {
  await open('l2')
  await screen.findByText('5개')
  const mockFetch = globalThis.fetch
  let arrive = () => {}
  const late = new Promise<void>((resolve) => { arrive = resolve })
  let sent = 0
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (!String(input).endsWith('/20130/answer') || ++sent > 1) return mockFetch(input, init)
    await late
    return code === '200' ? mockFetch(input, init) : Response.json({ code, message: '', fields: [] }, { status: 409 })
  })
  press('오늘 복습 다시 풀기')
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))
  press('정답 확인')
  press('나가기')
  press('오늘 복습 다시 풀기')
  await solve('모르겠어요')
  press('다음 문제')
  fireEvent.click(screen.getByRole('radio', { name: '모르겠어요' }))

  await act(async () => {
    arrive()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })

  expect(screen.queryByText('빠진 문제예요')).toBeNull()
  expect(screen.getByRole('region', { name: '문제 2' })).toBeTruthy()
  expect(screen.getByRole('radio', { checked: true })).toBeTruthy()
  expect(screen.getByRole<HTMLProgressElement>('progressbar').value).toBe(1)
})
