import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const SECRET = ['learner@example.com', '김토익', 'fake-password', 'SESSION=abc', 'mandatory']
const realFetch = globalThis.fetch
// oxlint-disable-next-line typescript/no-explicit-any -- 나간 JSON을 그대로 본다
let sent: { body: string; event: any }[]

beforeEach(() => {
  vi.resetModules()
  sent = []
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@sentry.example.com/1')
  vi.stubEnv('VITE_APP_ENV', 'demo')
  vi.stubEnv('VITE_RELEASE', 'commit-1')
  // 실제 SDK가 밖으로 보내는 글을 그대로 받는다
  globalThis.fetch = async (_url, init) => {
    const body = typeof init?.body === 'string' ? init.body : new TextDecoder().decode(init?.body as Uint8Array)
    sent.push({ body, event: JSON.parse(body.split('\n')[2]!) })
    return new Response('{}')
  }
  history.replaceState(null, '', '/study?email=learner@example.com#mandatory')
})
afterEach(() => {
  vi.unstubAllEnvs()
  globalThis.fetch = realFetch
  document.body.innerHTML = ''
})

/** 우리 파일에서 난 것처럼 만든다 */
function ours<E extends Error>(error: E) {
  error.stack = `${error.name}: ${error.message}\n    at solve (${location.origin}/assets/index-a.js?user=learner@example.com:10:20)`
  return error
}
async function start() {
  const report = await import('./report')
  await report.startErrorReport()
  return report
}

test('나가는 글에는 정한 값만 있고, 이메일, 이름, 답, 쿠키가 없다', async () => {
  const { reportError } = await start()
  document.cookie = 'SESSION=abc'
  document.body.innerHTML = `<input value="fake-password"><p>김토익 mandatory</p>`
  document.querySelector('input')!.click()
  console.log(SECRET.join())
  reportError(ours(new Error(SECRET.join())))
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  const { body, event } = sent[0]!
  for (const secret of SECRET) expect(body).not.toContain(secret)
  const allowed = ['environment', 'event_id', 'exception', 'level', 'platform', 'release', 'request', 'sdk', 'tags', 'timestamp']
  expect(Object.keys(event).filter((key) => !allowed.includes(key))).toEqual([])
  expect(event).toMatchObject({ environment: 'demo', release: 'commit-1', tags: { page: '/study' }, request: { headers: { 'User-Agent': navigator.userAgent } } })
  expect(event.request).toEqual({ headers: { 'User-Agent': navigator.userAgent } })
  expect(event.exception.values[0]).toMatchObject({ type: 'Error', value: '(글은 보내지 않음)' })
  expect(event.exception.values[0].stacktrace.frames[0]).toMatchObject({ function: 'solve', filename: `${location.origin}/assets/index-a.js`, lineno: 10 })
  // 접속한 IP로 사람을 찾지 않게 한다
  expect(event.sdk.settings.infer_ip).toBe('never')
})

test.each([
  ["Cannot read properties of undefined (reading 'choice')", "Cannot read properties of undefined (reading 'choice')"],
  ['items.map is not a function', 'items.map is not a function'],
  ["Cannot create property 'a' on string 'learner@example.com'", '(글은 보내지 않음)'],
  ['Minified React error #31; visit https://react.dev/errors/31?args[]=learner@example.com', 'Minified React error #31'],
])('오류의 글은 값이 섞이지 않는 것만 보낸다: %s', async (message, expected) => {
  const { reportError } = await start()
  reportError(ours(new TypeError(message)))
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]!.event.exception.values[0].value).toBe(expected)
})

test('서버 오류는 요청 번호와 함께 보내고, 주소의 번호와 쿼리는 지운다', async () => {
  const { reportServerError } = await start()
  reportServerError('POST', '/api/study/items/31/answer?a=1', new Response('', { status: 503, headers: { 'X-Request-Id': 'request-1' } }))
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]!.event.tags).toEqual({ page: '/study', api: 'POST /api/study/items/:id/answer', status: '503', requestId: 'request-1' })
})

test('한 화면에서 여러 API가 함께 실패하면 모두 보내고, 같은 API는 한 번만 보낸다', async () => {
  const { reportServerError } = await start()
  for (const path of ['/api/me/progress', '/api/me/analysis', '/api/me/analysis']) reportServerError('GET', path, new Response('', { status: 500 }))
  await vi.waitFor(() => expect(sent).toHaveLength(2))
  await new Promise((done) => setTimeout(done, 20))
  expect(sent.map(({ event }) => event.fingerprint)).toEqual([['GET /api/me/progress', '500'], ['GET /api/me/analysis', '500']])
})

test('SDK를 받기 전에 난 오류도 보내고, 처리하지 못한 오류를 잡는다', async () => {
  const report = await import('./report')
  const started = report.startErrorReport()
  window.dispatchEvent(new ErrorEvent('error', { error: ours(new TypeError('a is not a function')) }))
  await started
  window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: ours(new TypeError('b is not a function')) }))
  await vi.waitFor(() => expect(sent.map(({ event }) => event.exception.values[0].value)).toEqual(['a is not a function', 'b is not a function']))
})

test('많아도 10개까지만 보낸다', async () => {
  const { reportError } = await start()
  for (let i = 0; i < 20; i++) reportError(ours(new TypeError(`f${i} is not a function`)))
  await vi.waitFor(() => expect(sent).toHaveLength(10))
  await new Promise((done) => setTimeout(done, 20))
  expect(sent).toHaveLength(10)
})

test('브라우저 확장 프로그램의 오류와 되풀이된 서버 오류는 보내는 수에 세지 않는다', async () => {
  const { reportError, reportServerError } = await start()
  for (let i = 0; i < 10; i++) {
    const other = new Error(`확장 ${i}`)
    other.stack = `Error: 확장 ${i}\n    at run (chrome-extension://abc/a.js:${i + 1}:1)`
    reportError(other)
  }
  for (let i = 0; i < 10; i++) reportServerError('GET', '/api/me/analysis', new Response('', { status: 503 }))
  reportError(ours(new TypeError('a is not a function')))
  await vi.waitFor(() => expect(sent.map(({ event }) => event.exception.values[0].value)).toEqual(['서버 오류', 'a is not a function']))
})

test('SDK를 받기 전에는 10개까지만 모아 둔다', async () => {
  const report = await import('./report')
  for (let i = 0; i < 11; i++) report.reportServerError('GET', '/api/me/analysis', new Response('', { status: 503 }))
  report.reportError(ours(new TypeError('late is not a function')))
  await report.startErrorReport()
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  await new Promise((done) => setTimeout(done, 20))
  expect(sent).toHaveLength(1)
})

test('오류의 이름에 값이 섞이면 보내지 않는다', async () => {
  const { reportError } = await start()
  const named = new Error('a')
  named.name = 'learner@example.com'
  reportError(ours(named))
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]!.event.exception.values[0].type).toBe('Error')
  expect(sent[0]!.body).not.toContain('learner@example.com')
})

test('주소를 넣지 않으면 아무것도 보내지 않는다', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', '')
  const { reportError } = await start()
  reportError(ours(new Error('오류')))
  window.dispatchEvent(new ErrorEvent('error', { error: new Error('오류') }))
  await new Promise((done) => setTimeout(done, 20))
  expect(sent).toEqual([])
})
