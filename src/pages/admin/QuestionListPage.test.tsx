import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import { startScenario } from '@/mocks/scenarios'
import { installMockServer } from '@/mocks/server'
import { QuestionListPage } from './QuestionListPage'

const realFetch = globalThis.fetch
let wide = true
beforeAll(() => {
  // 넓으면 1024px, 좁으면 1023px인 화면으로 본다
  window.matchMedia = (query: string) =>
    ({ matches: (wide ? 1024 : 1023) >= Number(/^\(min-width: (\d+)px\)$/.exec(query)?.[1]), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
beforeEach(() => {
  wide = true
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
const openStock = () => fireEvent.click(screen.getByRole('tab', { name: '안 푼 문제 수' }))
const codes = () => screen.getAllByRole('button', { name: /^FAKE-/ }).map((button) => button.textContent)

test('[FR-CNT-004] 쪽을 넘기고, 거르면 1쪽으로 가고, 조건을 지운다', async () => {
  open()
  await screen.findByRole('button', { name: 'FAKE-0001' })
  press('다음')
  expect(await screen.findByRole('button', { name: 'FAKE-0024' })).toBeTruthy()
  expect(screen.getByText('2쪽')).toBeTruthy()
  pick('유형', '전치사')
  await screen.findByRole('button', { name: 'FAKE-0015' })
  expect(codes()).toEqual(['FAKE-0013', 'FAKE-0014', 'FAKE-0015'])
  expect(screen.getByText('1쪽')).toBeTruthy()
  pick('상태', 'HIDDEN')
  expect(await screen.findByText('조건에 맞는 문제가 없어요')).toBeTruthy()
  press('조건 지우기')
  expect(await screen.findByRole('button', { name: 'FAKE-0001' })).toBeTruthy()
})

test('[FR-CNT-004] 줄을 누르면 목록은 남고 문제, 정답, 해설이 열린다', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'FAKE-0001' }))
  const panel = within(await screen.findByRole('region', { name: 'FAKE-0001' }))
  expect(await panel.findByText('정답')).toBeTruthy()
  // 넓으면 표 안이 아니라 오른쪽에 열린다
  expect(screen.getByRole('region', { name: 'FAKE-0001' }).closest('table')).toBeNull()
  expect(panel.getByText(/동사 inspected를 꾸미므로/)).toBeTruthy()
  expect(panel.getByText(/푼 사람 12명/)).toBeTruthy()
  expect(codes()).toHaveLength(20)
  fireEvent.click(panel.getByRole('button', { name: '닫기' }))
  expect(screen.queryByRole('region', { name: 'FAKE-0001' })).toBeNull()
})

test('[화면설계 3-8] 숨긴 문제는 숨긴 날과 이유, 허락 상태를 보인다', async () => {
  startScenario('rights')
  open()
  await screen.findByRole('button', { name: 'FAKE-0001' })
  press('다음')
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
  expect(await screen.findByRole('button', { name: 'FAKE-0001' })).toBeTruthy()
})

const openPanel = async (code: string) => {
  fireEvent.click(await screen.findByRole('button', { name: code }))
  return within(await screen.findByRole('region', { name: code }))
}
const row = (code: string) => screen.getByRole('button', { name: code }).closest('tr')!.textContent
const confirmButton = (name: string) => within(screen.getByRole('dialog')).getByRole<HTMLButtonElement>('button', { name })
const writeReason = (value: string) => fireEvent.change(screen.getByLabelText(/이유 \(꼭 쓰기/), { target: { value } })

test('[FR-CNT-004] 이유를 고르고 써야 숨기고, 다시 공개할 때도 이유를 쓴다', async () => {
  open()
  const panel = await openPanel('FAKE-0001')
  fireEvent.click(await panel.findByRole('button', { name: '숨기기' }))
  expect(confirmButton('숨기기').disabled).toBe(true)
  fireEvent.click(screen.getByLabelText('정답이 틀림'))
  writeReason('   ')
  expect(confirmButton('숨기기').disabled).toBe(true)
  writeReason('보기 두 개가 정답이 됨')
  fireEvent.click(confirmButton('숨기기'))
  expect(await screen.findByText('숨겼어요')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(row('FAKE-0001')).toContain('숨김')
  expect(panel.getByText(/정답이 틀림 — 보기 두 개가 정답이 됨/)).toBeTruthy()

  fireEvent.click(panel.getByRole('button', { name: '다시 공개' }))
  expect(screen.getByLabelText<HTMLTextAreaElement>(/이유 \(꼭 쓰기/).value).toBe('')
  expect(confirmButton('다시 공개').disabled).toBe(true)
  writeReason('확인해 보니 맞음')
  fireEvent.click(confirmButton('다시 공개'))
  expect(await screen.findByText('다시 공개했어요')).toBeTruthy()
  expect(row('FAKE-0001')).toContain('공개')
})

test('[FR-CNT-004] 허락 상태가 허용이 아니면 다시 공개가 없다', async () => {
  startScenario('rights')
  open()
  await screen.findByRole('button', { name: 'FAKE-0001' })
  press('다음')
  const panel = await openPanel('FAKE-0024')
  expect(await panel.findByText('사용 허락을 확인해야 다시 공개할 수 있어요')).toBeTruthy()
  expect(panel.queryByRole('button', { name: '다시 공개' })).toBeNull()
})

test('[화면설계 3-8] 숨기지 못하면 이유를 남기고 다시 시도하고, 이미 바뀌었으면 알리고 다시 불러온다', async () => {
  open()
  const panel = await openPanel('FAKE-0001')
  fireEvent.click(await panel.findByRole('button', { name: '숨기기' }))
  fireEvent.click(screen.getByLabelText('다른 이유'))
  writeReason('겹치는 문제')
  const mockFetch = globalThis.fetch
  globalThis.fetch = () => Promise.reject(new TypeError('끊김'))
  fireEvent.click(confirmButton('숨기기'))
  expect((await screen.findByRole('alert')).textContent).toContain('상태를 바꾸지 못했어요')
  expect(screen.getByLabelText<HTMLTextAreaElement>(/이유 \(꼭 쓰기/).value).toBe('겹치는 문제')
  globalThis.fetch = mockFetch
  // 그사이 다른 사람이 숨겼다
  await fetch('/api/admin/questions/1', { method: 'PATCH', body: JSON.stringify({ status: 'HIDDEN', reasonCode: 'RIGHTS', reason: '먼저 숨김' }) })
  fireEvent.click(confirmButton('다시 시도'))
  expect(await screen.findByText('다른 사람이 먼저 바꿨어요')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(panel.getByText(/권리 확인 — 먼저 숨김/)).toBeTruthy()
})

test('[FR-CNT-009] 안 푼 문제가 적은 것부터 보이고, 줄을 누르면 그 유형으로 거른 목록만 열린다', async () => {
  open()
  await openPanel('FAKE-0001')
  openStock()
  await screen.findByRole('button', { name: '전치사 난이도 3 문제 보기' })
  expect(screen.getByText('최근 7일에 학습한 사람 24명')).toBeTruthy()
  const rows = screen.getAllByRole('row').slice(1).map((item) => [...item.children].map((child) => child.textContent))
  expect(rows).toHaveLength(40)
  expect(rows.slice(0, 3)).toEqual([
    ['접속사', '5', '0', '0공개한 문제 없음'],
    ['관용 표현', '5', '0', '0공개한 문제 없음'],
    ['전치사', '3', '40', '2'],
  ])
  press('전치사 난이도 3 문제 보기')
  expect(screen.queryByRole('region', { name: 'FAKE-0001' })).toBeNull()
  // 새 목록이 올 때까지 앞의 목록이 남아 있다
  await waitFor(() => expect(codes()).toEqual(['FAKE-0013', 'FAKE-0014', 'FAKE-0015']))
  expect(screen.getByLabelText<HTMLSelectElement>('유형').value).toBe('전치사')
})

test('[FR-CNT-009] 학습한 사람이 5명보다 적으면 수 대신 안내를 보인다', async () => {
  startScenario('fewlearners')
  open()
  openStock()
  expect(await screen.findByText('학습한 사람이 적어 아직 보이지 않아요')).toBeTruthy()
  const averages = screen.getAllByRole('row').slice(1).map((item) => item.lastElementChild!.textContent)
  expect(averages).toHaveLength(40)
  expect(averages.every((text) => text.startsWith('—'))).toBe(true)
})

test('[화면설계 3-8] 탭은 화살표 키로 옮긴다', () => {
  open()
  const tab = screen.getByRole('tab', { name: '문제' })
  tab.focus()
  fireEvent.keyDown(tab, { key: 'ArrowRight' })
  expect(document.activeElement?.textContent).toBe('안 푼 문제 수')
  expect(document.activeElement?.getAttribute('aria-selected')).toBe('true')
})

test('[화면설계 3-8] 좁은 화면에서는 누른 줄 바로 아래에 펴고, 다시 누르면 접는다', async () => {
  wide = false
  open()
  for (const code of ['FAKE-0002', 'FAKE-0003']) {
    const panel = await openPanel(code)
    expect(panel.getByRole('heading', { name: code }).closest('tr')?.previousElementSibling?.textContent).toContain(code)
    expect(screen.getAllByRole('region')).toHaveLength(1)
  }
  press('FAKE-0003')
  expect(screen.queryByRole('region')).toBeNull()
})

test('[화면설계 3-8] 좁은 화면에서 숨긴 문제가 거른 목록에서 빠져도 숨겼다고 알리고 초점을 알림으로 옮긴다', async () => {
  wide = false
  open()
  await screen.findByRole('button', { name: 'FAKE-0001' })
  pick('상태', 'PUBLISHED')
  const panel = await openPanel('FAKE-0001')
  fireEvent.click(await panel.findByRole('button', { name: '숨기기' }))
  fireEvent.click(screen.getByLabelText('다른 이유'))
  writeReason('겹치는 문제')
  fireEvent.click(confirmButton('숨기기'))
  expect(await screen.findByText('숨겼어요')).toBeTruthy()
  await waitFor(() => expect(screen.queryByRole('button', { name: 'FAKE-0001' })).toBeNull())
  await waitFor(() => expect(document.activeElement?.textContent).toBe('숨겼어요'))
})
