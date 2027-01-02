// @vitest-environment node
import { readFileSync } from 'node:fs'
import { beforeEach, expect, test, vi } from 'vitest'

const ORIGIN = 'https://app.example.com'
const code = readFileSync('public/sw.js', 'utf8')
const page = (version: string) => `<script type="module" src="/assets/index-${version}.js"></script><link rel="stylesheet" href="/assets/index-${version}.css">`

let store: Map<string, Response>
let server: (path: string) => Response
let fetched: string[]
let handlers: Record<string, (event: object) => void>

const pathOf = (input: string | { url: string }) => new URL(typeof input === 'string' ? input : input.url, ORIGIN).pathname
const html = (body: string) => new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
const offline = () => { throw new TypeError('offline') }
const normal = (version: string) => (path: string) =>
  path.startsWith('/assets/') ? new Response(`file ${path}`, { headers: { 'Content-Type': 'text/javascript' } }) : html(page(version))

beforeEach(() => {
  store = new Map()
  fetched = []
  handlers = {}
  server = normal('a')
  const fetchFake = async (input: string | { url: string }) => {
    fetched.push(pathOf(input))
    return server(pathOf(input))
  }
  const cache = {
    match: async (input: string | { url: string }) => store.get(pathOf(input))?.clone(),
    put: async (input: string | { url: string }, response: Response) => void store.set(pathOf(input), response),
    delete: async (input: { url: string }) => store.delete(pathOf(input)),
    keys: async () => [...store.keys()].map((path) => ({ url: ORIGIN + path })),
    addAll: async (paths: string[]) => {
      const files = await Promise.all(paths.map(fetchFake))
      paths.forEach((path, index) => store.set(path, files[index]!))
    },
  }
  const caches = { open: async () => cache, match: cache.match, keys: async () => ['screen-v1'], delete: vi.fn() }
  const self = {
    location: { origin: ORIGIN },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
    addEventListener: (name: string, handler: (event: object) => void) => { handlers[name] = handler },
  }
  new Function('self', 'caches', 'fetch', code)(self, caches, fetchFake)
})

/** 서비스 워커에 보낸다. 다루지 않으면 null */
async function send(path: string, { mode = 'cors', method = 'GET' } = {}) {
  const waits: Promise<unknown>[] = []
  let answer: Promise<Response> | null = null
  handlers.fetch!({
    request: { url: new URL(path, ORIGIN).href, mode, method },
    respondWith: (response: Promise<Response>) => { answer = response },
    waitUntil: (work: Promise<unknown>) => waits.push(work),
  })
  const response = answer === null ? null : await (answer as Promise<Response>)
  await Promise.all(waits)
  return response
}
async function install() {
  let work: Promise<unknown> | undefined
  handlers.install!({ waitUntil: (one: Promise<unknown>) => { work = one } })
  await work
}
const visit = (path: string) => send(path, { mode: 'navigate' })

test.each([
  ['/api/me', 'GET', 'cors'],
  ['/api/me', 'GET', 'navigate'],
  ['/api/study/items/1/answer', 'POST', 'cors'],
  ['/swagger-ui/index.html', 'GET', 'navigate'],
  ['/v3/api-docs', 'GET', 'cors'],
  ['https://other.example.com/assets/a.js', 'GET', 'cors'],
])('[D-087] %s (%s, %s)는 다루지 않고 저장하지도 않는다', async (path, method, mode) => {
  expect(await send(path, { method, mode })).toBeNull()
  expect([...store.keys()]).toEqual([])
})

test('한 번 연 뒤에는 인터넷이 끊겨도 어느 주소든 앱의 틀이 열린다', async () => {
  await install()
  expect([...store.keys()].sort()).toEqual(['/assets/index-a.css', '/assets/index-a.js', '/index.html'])
  server = offline
  expect(await (await visit('/words'))?.text()).toBe(page('a'))
  expect(await (await send('/assets/index-a.js'))?.text()).toBe('file /assets/index-a.js')
})

test('새 버전을 배포하면 바로 새 화면을 주고 앞 버전의 파일을 지운다', async () => {
  await install()
  await send('/assets/font-old.woff2')
  server = normal('b')
  expect(await (await visit('/'))?.text()).toBe(page('b'))
  expect([...store.keys()].sort()).toEqual(['/assets/index-b.css', '/assets/index-b.js', '/index.html'])
})

test('새 버전의 파일을 받다가 끊기면 앞 버전이 그대로 남는다', async () => {
  await install()
  server = (path) => (path.startsWith('/assets/') ? offline() : html(page('b')))
  await visit('/')
  server = offline
  expect(await (await visit('/'))?.text()).toBe(page('a'))
  expect(await (await send('/assets/index-a.js'))?.text()).toBe('file /assets/index-a.js')
})

test('서버 오류나 없는 파일에 온 HTML은 저장하지 않는다', async () => {
  await install()
  server = () => new Response('점검 중', { status: 503, headers: { 'Content-Type': 'text/html' } })
  expect((await visit('/'))?.status).toBe(503)
  server = () => html('<p>없는 파일</p>')
  await send('/assets/none.js')
  server = offline
  expect(await (await visit('/'))?.text()).toBe(page('a'))
  await expect(send('/assets/none.js')).rejects.toThrow('offline')
})

test('서버가 4초 넘게 답하지 않으면 저장한 화면을 먼저 연다', async () => {
  await install()
  vi.useFakeTimers()
  let answer!: (response: Response) => void
  server = () => new Promise<Response>((done) => { answer = done }) as unknown as Response
  const opened = visit('/')
  await vi.advanceTimersByTimeAsync(4_000)
  answer(html(page('a')))
  vi.useRealTimers()
  expect(await (await opened)?.text()).toBe(page('a'))
})
