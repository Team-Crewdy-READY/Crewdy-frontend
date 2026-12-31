import type { Consent, Role } from '@/features/account/types'
import { getMockMe, me } from './account'
import { MockError, type MockHandler } from './handler'

/** 앱을 열면 로그인된 채로 시작한다. ?mock=expired면 로그인이 끝난 채로 시작한다 */
export const session = { isOpen: true, failCount: 0, blockedUntil: 0 }

/** 가짜 계정. 비밀번호는 둘 다 같다 */
const MOCK_PASSWORD = 'toeic12345'
const roles: Record<string, Role> = { 'learner@example.com': 'LEARNER', 'admin@example.com': 'CONTENT_ADMIN' }

export function startSession(isOpen: boolean, role: Role) {
  Object.assign(session, { isOpen, failCount: 0, blockedUntil: 0 })
  me.role = role
}

// shortcut: 이메일마다가 아니라 함께 세고, 10분이 지나면 처음부터 세는 것은 하지 않는다. 실제 제한은 서버가 한다
function login({ email = '', password = '' }: { email?: string; password?: string }) {
  const fields = [
    ...(email.trim() ? [] : [{ name: 'email', message: '이메일을 넣어 주세요.' }]),
    ...(password ? [] : [{ name: 'password', message: '비밀번호를 넣어 주세요.' }]),
  ]
  if (fields.length) throw new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', fields)
  if (Date.now() < session.blockedUntil) {
    throw new MockError(429, 'TOO_MANY_ATTEMPTS', '잠시 뒤에 다시 시도해 주세요.', [], Math.ceil((session.blockedUntil - Date.now()) / 1_000))
  }
  const role = roles[email.trim().toLowerCase()]
  if (!role || password !== MOCK_PASSWORD) {
    session.failCount += 1
    // 5번 틀리면 1분, 또 5번 틀리면 3분 (D-098)
    if (session.failCount % 5 === 0) session.blockedUntil = Date.now() + (session.failCount === 5 ? 60_000 : 180_000)
    throw new MockError(401, 'LOGIN_FAILED', '이메일이나 비밀번호가 맞지 않아요.')
  }
  startSession(true, role)
  return getMockMe()
}

/** 글의 원본은 docs의 동의_문구 4장이다. 필수 동의의 글은 가입 화면과 함께 넣는다 (Crewdy-docs#171) */
const consent: Consent = {
  version: '2026-12-v1',
  items: [
    {
      code: 'AI_ANALYSIS',
      required: false,
      label: '[선택] AI가 내 학습 결과를 분석하는 데 동의해요',
      description: '동의하지 않아도 모든 문제를 풀 수 있고, 기본 분석을 보여 드려요. 내 정보에서 언제든 바꿀 수 있어요.',
      detail: [
        { kind: 'TEXT', text: '약한 부분을 글로 설명해 드리려고 아래 값을 Google의 AI(Gemini)에 보내요.' },
        {
          kind: 'LIST',
          items: [
            '보내는 것: Part 5의 값만 보내요. 다른 파트의 결과는 보내지 않아요. 파트와 유형 이름, 유형마다 푼 수와 정답률, 지난주와의 차이, 평균 푼 시간, 약한 유형인지, 틀린 원인별 수, 지금 수준, 남은 문제 수, 하루 문제 수',
            '보내지 않는 것: 이름, 이메일, 계정 번호, 문제와 보기, 해설, 지문, 음원, 고른 답',
            '보관: 받은 분석은 탈퇴할 때까지 보관해요.',
            'Google에서: 보낸 값을 Google의 제품을 개선하는 데 쓰지 않아요. 잘못된 사용을 막으려고 일정 기간(❓) 보관하고, Google의 시설이 있는 다른 나라에 잠시 저장될 수 있어요. 문제가 있어 보이는 값은 권한이 있는 Google 직원이 볼 수 있어요.',
            '동의를 끄면 새로 보내지 않아요. 마지막 AI 분석은 다음 분석이 나올 때까지 볼 수 있어요.',
          ].map((text) => ({ text, items: [] })),
        },
      ],
    },
  ],
}

export const authHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/auth/consent', handle: () => consent },
  { method: 'POST', path: '/api/auth/login', handle: ({ body }) => login(body as { email?: string; password?: string }) },
  { method: 'POST', path: '/api/auth/logout', status: 204, handle: () => { session.isOpen = false } },
]
