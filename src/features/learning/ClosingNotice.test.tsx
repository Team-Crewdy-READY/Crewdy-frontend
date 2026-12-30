import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ClosingNotice } from './ClosingNotice'
import { todayStudyKey } from './queries'
import type { StudyItem } from './types'

const left = { excluded: false, result: null } as StudyItem
const solved = { excluded: false, result: {} } as StudyItem
const hidden = { excluded: true, result: null } as StudyItem

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function openAt(time: string, items: StudyItem[] | null = [solved, left], date = '2027-01-13') {
  vi.setSystemTime(new Date(`${date}T${time}+09:00`))
  const client = new QueryClient()
  if (items) client.setQueryData(todayStudyKey, { date, items })
  render(
    <QueryClientProvider client={client}>
      <ClosingNotice />
    </QueryClientProvider>,
  )
  return client
}
const notice = () => screen.queryByRole('status')?.textContent
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

test('[검증시나리오 4장] 23:44:59에는 없고 23:45:00에 15분 뒤가 보인다', async () => {
  openAt('23:44:59')
  expect(notice()).toBeUndefined()
  await pass(1000)
  expect(notice()).toBe('15분 뒤 오늘 기록이 종료돼요')
})

test('[인수 조건 16] 23:50에 열면 10분 뒤이고, 시간이 지나면 보이는 글이 바뀌고, 자정에 사라진다', async () => {
  openAt('23:50:00')
  expect(notice()).toBe('10분 뒤 오늘 기록이 종료돼요')
  await pass(9 * 60_000)
  expect(screen.getByText('1분 뒤 오늘 기록이 종료돼요')).toBeTruthy()
  expect(notice()).toBe('10분 뒤 오늘 기록이 종료돼요')
  await pass(60_000)
  expect(notice()).toBeUndefined()
})

test('닫으면 다시 열어도 그날은 나오지 않고, 다음 날에는 나온다', () => {
  openAt('23:46:00')
  fireEvent.click(screen.getByRole('button', { name: '종료 알림 닫기' }))
  expect(notice()).toBeUndefined()
  cleanup()
  openAt('23:50:00')
  expect(notice()).toBeUndefined()
  cleanup()
  openAt('23:50:00', [left], '2027-01-14')
  expect(notice()).toBe('10분 뒤 오늘 기록이 종료돼요')
})

test.each([
  ['다 풀었음', [solved, solved]],
  ['남은 문제가 모두 숨겨짐', [solved, hidden]],
  ['문제가 0개', []],
  ['세트를 불러오기 전', null],
])('[D-061] %s이면 보이지 않는다', (_, items) => {
  openAt('23:50:00', items)
  expect(notice()).toBeUndefined()
})

test('[D-061] 보이는 동안 다 풀면 사라진다', async () => {
  const client = openAt('23:50:00')
  client.setQueryData(todayStudyKey, { date: '2027-01-13', items: [solved, solved] })
  await pass(1000)
  expect(notice()).toBeUndefined()
})
