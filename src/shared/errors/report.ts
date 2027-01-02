/** 오류와 함께 보낼 짧은 값. 사람을 알 수 있는 값은 넣지 않는다. 보낼 수 있는 이름은 sentry.ts에 있다 */
type Tags = Partial<Record<'api' | 'status' | 'requestId', string>>
type Send = (error: unknown, tags: Tags) => void

/** 한 번 연 화면에서 보내는 수. 같은 오류가 되풀이돼도 무료 한도를 다 쓰지 않는다 */
const MAX_REPORTS = 10

let send: Send | null = null
let waiting: [unknown, Tags][] = []
let count = 0

/** 주소(DSN)를 넣고 빌드했을 때만 켜진다 */
const isOn = () => Boolean(import.meta.env.VITE_SENTRY_DSN)

/** 화면의 오류를 알린다. 꺼져 있으면 아무 일도 없다. 알리다가 실패해도 화면에는 영향이 없다 */
export function reportError(error: unknown, tags: Tags = {}) {
  if (!isOn() || count >= MAX_REPORTS) return
  count += 1
  if (send) send(error, tags)
  else waiting.push([error, tags])
}

/** 서버가 낸 오류(5xx). 요청 번호로 Loki의 로그를 찾는다. 주소의 번호는 지운다 */
export function reportServerError(method: string, path: string, response: Response) {
  reportError(new Error('서버 오류'), {
    api: `${method} ${path.split('?')[0]!.replace(/\/\d+(?=\/|$)/g, '/:id')}`,
    status: String(response.status),
    requestId: response.headers.get('X-Request-Id') ?? undefined,
  })
}

/** 앱을 켤 때 한 번 부른다. SDK는 첫 화면을 늦추지 않게 따로 받고, 그동안의 오류는 모아 두었다가 보낸다 */
export async function startErrorReport() {
  if (!isOn()) return
  window.addEventListener('error', ({ error }) => error && reportError(error))
  window.addEventListener('unhandledrejection', ({ reason }) => reportError(reason))
  try {
    send = (await import('./sentry')).createSend()
    waiting.forEach(([error, tags]) => send?.(error, tags))
  } catch {
    // 받지 못하면 이번에는 보내지 않는다
  }
  waiting = []
}
