import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { routes } from '@/app/routes'
import type { Goal } from '@/features/account/types'
import { todayStudyKey } from '@/features/learning/queries'
import { me } from '@/mocks/account'
import { installMockServer } from '@/mocks/server'

const realFetch = globalThis.fetch
let sent: unknown[]
let failing: string | null

beforeEach(() => {
  me.goal = null
  sent = []
  failing = null
  installMockServer(0)
  const mockFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    if (init?.method === 'PUT') sent.push(JSON.parse(String(init.body)))
    if (input === failing) throw new TypeError('offline')
    return mockFetch(input, init)
  }
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

async function open(goal: Goal | null = null, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  me.goal = goal
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/goal'] })} />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: '목표 설정' })
}
const score = () => screen.getByLabelText<HTMLInputElement>(/목표 점수/)
const date = () => screen.getByLabelText<HTMLInputElement>(/시험일/)
const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

test('[인수 조건 1] 700점과 시험일을 저장하면 같은 화면에 이번 주 계획이 보인다', async () => {
  await open()
  expect(screen.getByRole<HTMLInputElement>('radio', { name: /추천대로/ }).checked).toBe(true)
  type(score(), '700')
  type(date(), '2027-02-28')
  click('저장하기')
  expect(await screen.findByText('이번 주 목표 100문제')).toBeTruthy()
  expect(screen.getByText('하루 20문제 · 하루 단어 10개')).toBeTruthy()
  expect(screen.getByText('집중할 유형: 여러 유형 고르게')).toBeTruthy()
  expect(document.activeElement?.textContent).toBe('이번 주 계획')
  expect(document.body.textContent).not.toMatch(/목표 점수가 나|AI가 구성한/)
  expect(sent).toEqual([{ targetScore: 700, examDate: '2027-02-28' }])
  click('홈으로 가기')
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})

test.each([
  ['10문제', 60],
  ['30문제', 150],
])('[기획안 5-1] 하루 %s를 고르면 첫날은 최소 20문제라 이번 주 목표가 %i문제다', async (label, target) => {
  await open()
  fireEvent.click(screen.getByRole('radio', { name: label }))
  click('저장하기')
  expect(await screen.findByText(`이번 주 목표 ${target}문제`)).toBeTruthy()
})

test('[인수 조건 2] 건너뛰면 {}를 보내고 홈으로 간다. 목표는 null이 아니게 된다', async () => {
  await open()
  click('건너뛰기')
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
  expect(sent).toEqual([{}])
  expect(me.goal).toEqual({ targetScore: null, examDate: null, dailyCount: null })
})

test('[인수 조건 9] 저장하지 못하면 넣은 값이 남고, 다시 시도하면 고친 값을 보낸다', async () => {
  await open()
  failing = '/api/me/goal'
  type(score(), '700')
  click('저장하기')
  await screen.findByRole('alert')
  expect(score().value).toBe('700')
  failing = null
  type(score(), '750')
  click('다시 시도')
  expect(await screen.findByText('이번 주 목표 100문제')).toBeTruthy()
  expect(sent.at(-1)).toEqual({ targetScore: 750 })
})

test('[화면설계 3-1] 건너뛰기가 안 되면 다시 시도로 이어진다', async () => {
  await open()
  failing = '/api/me/goal'
  click('건너뛰기')
  expect((await screen.findByRole('alert')).textContent).toContain('건너뛰지 못했어요')
  failing = null
  click('다시 시도')
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})

test('[화면설계 3-1] 목표만 저장되고 계획이 안 오면 홈으로 갈 수 있다', async () => {
  await open()
  failing = '/api/me/plan'
  click('저장하기')
  expect((await screen.findByRole('alert')).textContent).toContain('목표는 저장했지만')
  click('홈으로 가기')
  expect(await screen.findByRole('heading', { name: '홈' })).toBeTruthy()
})

test.each(['5', '995', '702', '칠백'])('[인수 조건 3] 목표 점수 %s 는 보내지 않고 칸 아래에 이유를 보인다', async (value) => {
  await open()
  type(score(), value)
  click('저장하기')
  expect(await screen.findByText(/10점부터 990점까지/)).toBeTruthy()
  expect(score().value).toBe(value)
  expect(sent).toEqual([])
})

test('[인수 조건 3] 저장하기 전에도 칸을 떠나면 이유가 보이고, 고치면 사라진다', async () => {
  await open()
  const reason = () => screen.queryByText('10점부터 990점까지 5점 단위로 넣어 주세요.')
  fireEvent.change(score(), { target: { value: '702' } })
  expect(reason()).toBeNull()
  fireEvent.blur(score())
  expect(reason()).toBeTruthy()
  fireEvent.change(score(), { target: { value: '700' } })
  expect(reason()).toBeNull()
  fireEvent.change(score(), { target: { value: '' } })
  fireEvent.blur(score())
  expect(reason()).toBeNull()
  expect(sent).toEqual([])
})

test.each(['10', '990'])('[인수 조건 3] 목표 점수 %s 는 저장된다', async (value) => {
  await open()
  type(score(), value)
  click('저장하기')
  expect(await screen.findByRole('heading', { name: '이번 주 계획' })).toBeTruthy()
})

test('[인수 조건 4] 어제는 저장하지 않고 오늘은 저장된다', async () => {
  await open()
  expect(date().min).toBe('2027-01-13')
  type(date(), '2027-01-12')
  click('저장하기')
  expect(await screen.findByText(/오늘이나 그 뒤/)).toBeTruthy()
  type(date(), '2027-01-13')
  click('저장하기')
  expect(await screen.findByRole('heading', { name: '이번 주 계획' })).toBeTruthy()
  expect(sent).toEqual([{ examDate: '2027-01-13' }])
})

test('[API명세서 2장] 바꿀 때는 바꾼 칸만 보내고, 지운 칸은 null이다. 지난 시험일은 그대로 둘 수 있다', async () => {
  await open({ targetScore: 700, examDate: '2027-01-02', dailyCount: 10 })
  expect(screen.queryByRole('button', { name: '건너뛰기' })).toBeNull()
  expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeTruthy()
  expect(screen.queryByText(/내일부터/)).toBeNull()
  type(score(), '')
  click('저장하기')
  await screen.findByRole('heading', { name: '이번 주 계획' })
  expect(sent).toEqual([{ targetScore: null }])
  expect(me.goal).toEqual({ targetScore: null, examDate: '2027-01-02', dailyCount: 10 })
})

test('[화면설계 3-1] 오늘 세트를 이미 열었으면 하루 문제 수가 내일부터 바뀐다고 알린다', async () => {
  const client = new QueryClient()
  client.setQueryData(todayStudyKey, { date: me.today })
  await open({ targetScore: 700, examDate: null, dailyCount: null }, client)
  expect(screen.getByText('하루 문제 수는 내일부터 바뀌어요.')).toBeTruthy()
})
