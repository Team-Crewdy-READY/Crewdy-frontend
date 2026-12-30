import { afterEach, expect, test, vi } from 'vitest'
import { request } from '@/shared/api/client'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
})

test('?mock=loading은 10초 제한이 지나도 불러오는 중으로 남는다', async () => {
  const timer = new AbortController()
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timer.signal)
  history.replaceState(null, '', '/?mock=loading')
  installMockServer(0)
  const settled = vi.fn()
  request('GET', '/api/me').then(settled, settled)
  timer.abort()
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(settled).not.toHaveBeenCalled()
})
