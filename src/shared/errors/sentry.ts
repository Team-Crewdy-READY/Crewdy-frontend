import type { ErrorEvent, StackFrame } from '@sentry/browser'
import { captureException, dedupeIntegration, init } from '@sentry/browser'

/** 값이 섞이지 않는 글만 보낸다. 나머지 오류의 글에는 이메일이나 고른 답이 들어 있을 수 있다 (개발규칙 5장) */
const safeMessages = [
  /^Cannot (?:read|set) properties of (?:undefined|null) \((?:reading|setting) '[\w$]+'\)/,
  /^[\w$.]+ is not (?:a function|defined|iterable|a constructor)/,
  /^(?:undefined|null) is not an object \(evaluating '[\w$.]+'\)/,
  /^Minified React error #\d+/,
  /^(?:Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed)/,
  /^서버 오류$/,
]
const toSafeMessage = (text = '') => safeMessages.map((safe) => safe.exec(text)?.[0]).find(Boolean) ?? '(글은 보내지 않음)'

/** 오류의 이름에도 값을 넣을 수 있어, 한 낱말인 이름만 보낸다 */
const toSafeType = (type = '') => (/^\w+$/.test(type) ? type : 'Error')

/** 한 번 연 화면에서 보내는 수. 오류가 이어져도 무료 한도를 다 쓰지 않는다 */
const MAX_REPORTS = 10

/** 쿼리와 해시를 뺀 주소 */
const withoutQuery = (url = '') => url.split(/[?#]/)[0]!
const isOurs = ({ filename }: StackFrame) => filename?.startsWith(location.origin) ?? false

/**
 * 보낼 값만 새로 담는다. SDK가 모은 것에서 빼는 방식이면, SDK가 바뀌어 새로 모으는 값이 그대로 나간다.
 * 이름, 이메일, 계정 번호, 고른 답, 입력한 값, 쿠키, 누른 것의 기록, 화면 녹화는 담지 않는다.
 */
export function toSafeEvent(event: ErrorEvent): ErrorEvent | null {
  const errors = event.exception?.values ?? []
  const frames = errors.flatMap(({ stacktrace }) => stacktrace?.frames ?? [])
  const { api, status, requestId } = event.tags ?? {}
  // 브라우저 확장 프로그램이 낸 오류
  if (!api && frames.length > 0 && !frames.some(isOurs)) return null
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    release: event.release,
    environment: event.environment,
    exception: {
      values: errors.map(({ type, value, stacktrace }) => ({
        type: toSafeType(type),
        value: toSafeMessage(value),
        stacktrace: stacktrace && {
          frames: stacktrace.frames?.map(({ filename, function: name, lineno, colno, in_app }) => ({ filename: withoutQuery(filename), function: name, lineno, colno, in_app })),
        },
      })),
    },
    tags: { page: location.pathname, api, status, requestId },
    fingerprint: event.fingerprint,
    // 브라우저의 종류와 버전
    request: { headers: { 'User-Agent': navigator.userAgent } },
  }
}

export function createSend() {
  let sent = 0
  init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.VITE_APP_ENV,
    release: import.meta.env.VITE_RELEASE,
    // 기본으로 켜지는 것(누른 것의 기록, 세션, 주소)을 모두 끄고 하나만 쓴다
    defaultIntegrations: false,
    integrations: [dedupeIntegration()],
    dataCollection: { userInfo: false },
    sendClientReports: false,
    enhanceFetchErrorMessages: false,
    // 정말 보내는 것만 센다. 확장 프로그램의 오류와 dedupe가 버린 것까지 세면 우리 오류가 가지 못한다
    beforeSend: (event) => {
      const safe = sent < MAX_REPORTS ? toSafeEvent(event) : null
      if (safe) sent += 1
      return safe
    },
  })
  return (error: unknown, tags: Record<string, string | undefined>) => {
    // 서버 오류는 API마다 나눈다. 나누지 않으면 dedupe가 다른 API의 오류를 같은 것으로 보고 버린다
    const fingerprint = tags.api ? [tags.api, tags.status ?? ''] : undefined
    captureException(error, { tags, fingerprint })
  }
}
