import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { startScenario } from '@/mocks/scenarios'
import { installMockServer } from '@/mocks/server'
import { QuestionListPage } from './QuestionListPage'

const realFetch = globalThis.fetch
beforeEach(() => {
  installMockServer(0)
  startScenario('skipped')
})
afterEach(() => {
  cleanup()
  globalThis.fetch = realFetch
})

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <QuestionListPage />
    </QueryClientProvider>,
  )
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const pick = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const codes = () => screen.getAllByRole('button', { name: /^FAKE-/ }).map((button) => button.textContent)

test('[FR-CNT-004] 쪽을 넘기고, 거르면 1쪽으로 가고, 조건을 지운다', async () => {
  open()
  await screen.findByRole('button', { name: 'FAKE-0024' })
  press('다음')
  expect(await screen.findByRole('button', { name: 'FAKE-0001' })).toBeTruthy()
  expect(screen.getByText('2쪽')).toBeTruthy()
  pick('유형', '전치사')
  await screen.findByRole('button', { name: 'FAKE-0015' })
  expect(codes()).toEqual(['FAKE-0015', 'FAKE-0014', 'FAKE-0013'])
  expect(screen.getByText('1쪽')).toBeTruthy()
  pick('상태', 'HIDDEN')
  expect(await screen.findByText('조건에 맞는 문제가 없어요')).toBeTruthy()
  press('조건 지우기')
  expect(await screen.findByRole('button', { name: 'FAKE-0024' })).toBeTruthy()
})

test('[FR-CNT-004] 줄을 누르면 목록은 남고 문제, 정답, 해설이 열린다', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'FAKE-0024' }))
  const panel = within(await screen.findByRole('region', { name: 'FAKE-0024' }))
  expect(await panel.findByText('정답')).toBeTruthy()
  expect(panel.getByText(/~을 대신하다/)).toBeTruthy()
  expect(panel.getByText(/푼 사람 12명/)).toBeTruthy()
  expect(codes()).toHaveLength(20)
  fireEvent.click(panel.getByRole('button', { name: '닫기' }))
  expect(screen.queryByRole('region', { name: 'FAKE-0024' })).toBeNull()
})

test('[화면설계 3-8] 숨긴 문제는 숨긴 날과 이유, 허락 상태를 보인다', async () => {
  startScenario('rights')
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'FAKE-0024' }))
  expect(await screen.findByText(/허락 상태: 중지/)).toBeTruthy()
  expect(screen.getByText('2027-01-13')).toBeTruthy()
  expect(screen.getByText(/권리 확인 — 사용 허락이 끝남/)).toBeTruthy()
})

test('[화면설계 3-8] 불러오지 못하면 다시 시도한다', async () => {
  const mockFetch = globalThis.fetch
  globalThis.fetch = () => Promise.reject(new TypeError('끊김'))
  open()
  expect(await screen.findByText('불러오지 못했어요')).toBeTruthy()
  globalThis.fetch = mockFetch
  press('다시 시도')
  expect(await screen.findByRole('button', { name: 'FAKE-0024' })).toBeTruthy()
})
