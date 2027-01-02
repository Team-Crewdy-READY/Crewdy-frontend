import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { existsSync, readFileSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import { AppNotices } from './AppNotices'
import { InstallCard } from './InstallCard'
import { listenForInstall } from './install'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15'
const realFetch = globalThis.fetch

afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  globalThis.fetch = realFetch
})

const page = (version: string) => `<script type="module" src="/assets/index-${version}.js"></script>`
/** 앱을 떠났다가 돌아온다 */
const comeBack = () => act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
const serve = (version: string) => { globalThis.fetch = async () => new Response(page(version)) }

test('설치 정보의 아이콘이 모두 있고, 시작 주소에 다른 값이 붙지 않는다', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.json', 'utf8'))
  expect(manifest).toMatchObject({ name: 'Crewdy TOEIC', start_url: '/', scope: '/', display: 'standalone' })
  for (const { src } of manifest.icons) expect(existsSync(`public${src}`)).toBe(true)
  const index = readFileSync('index.html', 'utf8')
  for (const [, file] of index.matchAll(/href="(\/[^"]+)"/g)) expect(existsSync(`public${file}`)).toBe(true)
})

test('끊기면 답이 저장되지 않는다고 알리고, 이어지면 지운다', () => {
  const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  render(<AppNotices />)
  expect(screen.getByRole('status').textContent).toBe('')
  onLine.mockReturnValue(false)
  act(() => void window.dispatchEvent(new Event('offline')))
  expect(screen.getByRole('status').textContent).toContain('연결되기 전에는 답이 저장되지 않아요')
  onLine.mockReturnValue(true)
  act(() => void window.dispatchEvent(new Event('online')))
  expect(screen.getByRole('status').textContent).toBe('')
})

test('새 버전이 나오면 알리기만 하고, [나중에]를 누르면 다시 돌아올 때까지 보이지 않는다', async () => {
  document.head.innerHTML = page('a')
  render(<AppNotices />)
  serve('a')
  await comeBack()
  expect(screen.queryByText(/새 버전/)).toBeNull()
  serve('b')
  await comeBack()
  expect(await screen.findByText(/새 버전/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '나중에' }))
  expect(screen.queryByText(/새 버전/)).toBeNull()
  await comeBack()
  expect(await screen.findByText(/새 버전/)).toBeTruthy()
})

test('새 버전인지 알 수 없으면 알리지 않는다', async () => {
  document.head.innerHTML = page('a')
  render(<AppNotices />)
  globalThis.fetch = async () => { throw new TypeError('offline') }
  await comeBack()
  globalThis.fetch = async () => new Response('점검 중', { status: 503 })
  await comeBack()
  expect(screen.queryByText(/새 버전/)).toBeNull()
})

test('설치할 수 있는 브라우저에서는 [설치하기]가 설치 창을 한 번 연다', () => {
  listenForInstall()
  render(<InstallCard />)
  expect(screen.queryByText('홈 화면에 설치')).toBeNull()
  const prompt = vi.fn(async () => ({ outcome: 'accepted' }))
  act(() => void window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })))
  fireEvent.click(screen.getByRole('button', { name: '설치하기' }))
  expect(prompt).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('홈 화면에 설치')).toBeNull()
})

test('아이폰에서는 추가하는 방법을 알리고, 설치한 앱에서는 보이지 않는다', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
  const { unmount } = render(<InstallCard />)
  expect(screen.getByText(/홈 화면에 추가/)).toBeTruthy()
  unmount()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<InstallCard />)
  expect(screen.queryByText(/홈 화면에 추가/)).toBeNull()
})
