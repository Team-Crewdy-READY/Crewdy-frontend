import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { questions } from '@/mocks/questions'
import { startScenario } from '@/mocks/scenarios'
import { installMockServer } from '@/mocks/server'
import { findAnswerKeys } from '@/features/learning/answerKeys'
import { createQueryClient } from './queryClient'
import { routes } from './routes'

const realFetch = globalThis.fetch
/** 화면이 받은 응답마다 풀지 않은 문제와 단어에 든 정답의 칸 */
let leaked: string[]
let received: string[]

beforeEach(() => {
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
  installMockServer(0)
  const mockFetch = globalThis.fetch
  leaked = []
  received = []
  globalThis.fetch = async (input, init) => {
    const response = await mockFetch(input, init)
    received.push(String(input))
    leaked.push(...findAnswerKeys(await response.clone().json(), String(input)))
    return response
  }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

/** 앱을 연다. 다시 부르면 새로고침처럼 화면이 들고 있던 것이 모두 사라진다 */
function open(path: string) {
  cleanup()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <StrictMode>
      <QueryClientProvider client={createQueryClient(router)}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
  return router
}
const press = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }))
const go = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('link', { name }))
const card = async (name: string) => (await screen.findByRole('region', { name })).textContent

/** 보이는 문제를 푼다. 정답이 화면에 없으므로 문제의 원본에서 찾는다 */
async function solve(number: number, isWrong: (questionId: number) => boolean) {
  await screen.findByRole('region', { name: `문제 ${number}` })
  const sentence = screen.getByRole('heading', { level: 2 }).textContent
  const { questionId, answer } = questions.find((question) => question.sentence === sentence)!
  // 고르기 전에도, 고른 뒤에도 채점하기 전에는 보이지 않는다
  const expectHidden = () => {
    for (const hidden of ['해설', '해석', /^유형/, '왜 답이 아닐까요?', /정답$/, '다음 문제']) expect(screen.queryByText(hidden), String(hidden)).toBeNull()
  }
  expectHidden()
  fireEvent.click(isWrong(questionId) ? screen.getByRole('radio', { name: '모르겠어요' }) : screen.getAllByRole('radio')['ABCD'.indexOf(answer)]!)
  expectHidden()
  await press('정답 확인')
  expect(await screen.findByRole('heading', { name: isWrong(questionId) ? '아쉬워요' : '정답이에요' })).toBeTruthy()
  expect(screen.getByText('해설')).toBeTruthy()
}

test('[검증시나리오 2장] 첫날: 목표를 정하고, 스무 문제를 풀고, 복습을 확인하고, 현황을 본다', { timeout: 30_000 }, async () => {
  startScenario(null)
  open('/')
  fireEvent.change(await screen.findByRole('textbox', { name: /^목표 점수/ }), { target: { value: '700' } })
  await press('저장하기')
  await press('홈으로 가기')
  await press(/^오늘의 학습 시작/)

  // 가상데이터 6-1에서 L1이 틀리는 문제
  const isWrong = (questionId: number) => [2, 3, 9, 11, 14, 16, 22].includes(questionId)
  for (let number = 1; number <= 20; number++) {
    await solve(number, isWrong)
    // 도중에 새로고침해도 낸 답은 남고 다음 문제부터 잇는다
    if (number === 7) open('/study')
    else await press('다음 문제')
  }
  expect(await screen.findByText('20문제 중 13개 맞혔어요')).toBeTruthy()
  open('/study/result')
  expect(await screen.findByText('20문제 중 13개 맞혔어요')).toBeTruthy()

  // 틀린 문제의 복습일은 내일이다
  await press('내 학습 현황 보기')
  await go('오답 복습')
  expect(await screen.findByText('오늘 복습할 문제가 없어요')).toBeTruthy()
  await press('홈으로')
  await go('내 학습 현황')
  await screen.findByText('이번 주 목표 20% 달성')
  expect(await card('이번 주')).toContain('이번 주에 해결한 문제 20맞힘 13 · 틀림 7목표에 들어간 문제 20')
  expect(leaked).toEqual([])
})

test('[검증시나리오 5장] 오늘의 학습은 44를 64로 올리고, 복습은 푼 문제 수를 올리지 않는다', { timeout: 30_000 }, async () => {
  startScenario('l2')
  const router = open('/progress')
  await screen.findByText('이번 주 목표 24% 달성')
  expect(await card('이번 주')).toContain('이번 주에 해결한 문제 44')

  await router.navigate('/study')
  for (let number = 1; number <= 20; number++) {
    await solve(number, () => false)
    await press('다음 문제')
  }
  await screen.findByText('20문제 중 20개 맞혔어요')
  await go(/^오늘 복습 5문제/)
  await press('오늘 복습 다시 풀기')
  for (let number = 1; number <= 5; number++) {
    await solve(number, () => false)
    await press('다음 문제')
  }
  await screen.findByText('오늘 복습을 마쳤어요')
  await router.navigate('/progress')
  await screen.findByText('이번 주 목표 39% 달성')
  expect(await card('이번 주')).toContain('이번 주에 해결한 문제 64')
  expect(await card('이번 주')).toContain('목표에 들어간 문제 54')
  expect(await card('이번 주')).toContain('복습 10문제')
  expect(received).toContain('/api/reviews/today')
  expect(leaked).toEqual([])
})
