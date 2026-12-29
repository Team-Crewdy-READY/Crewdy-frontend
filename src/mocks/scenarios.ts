import type { Me } from '@/features/account/types'
import type { Choice } from '@/features/learning/types'
import { me } from './account'
import { analysisMock, resetAnalysis, SAMPLE_LESSON } from './analysis'
import { resetContent, stock, stopPermission } from './content'
import { reviewResults } from './reviews'
import { L1_QUESTION_IDS, results, solve, todaySet } from './study'
import { wordResults } from './words'

/** 가상데이터 4장의 L2가 오늘 세트를 열었을 때, 푸는 순서 */
const L2_QUESTION_IDS = [21, 14, 18, 11, 4, 22, 15, 1, 19, 12, 23, 16, 2, 20, 13, 6, 24, 17, 10, 3]
/** 가상데이터 6-2: 유형마다 L2가 푼 수와 맞힌 수 */
const L2_STATS = {
  품사: [9, 7], '문장 구조': [9, 8], 시제: [20, 15], 준동사: [8, 7], 전치사: [12, 5], 접속사: [9, 4], '문맥 어휘': [8, 7], '관용 표현': [8, 7],
} satisfies typeof todaySet.stats
/** 가상데이터 6-1: L1이 틀리는 답. 나머지는 모두 맞힌다 */
const L1_WRONG: Record<number, [Choice, number?]> = { 2: ['D', 8_000], 3: ['C'], 9: ['DONT_KNOW'], 11: ['D'], 14: ['A'], 16: ['A'], 22: ['B'] }
/** L2가 약한 두 유형에서 하나씩 틀린다. 나머지는 모두 맞힌다 */
const L2_WRONG: Record<number, [Choice, number?]> = { 14: ['A'], 16: ['A'] }

const L1: Partial<Me> = { accountId: 1, name: '김토익', aiConsent: true, goal: null }
const SKIPPED = { targetScore: null, examDate: null, dailyCount: null }

function setL1(goal: Me['goal']) {
  Object.assign(me, L1, { goal })
  Object.assign(todaySet, { requestedCount: 20, questionIds: L1_QUESTION_IDS, stats: {} })
}
function setL2(changes: Partial<typeof todaySet> = {}) {
  Object.assign(me, { accountId: 2, name: '이연습', aiConsent: true, goal: { ...SKIPPED, targetScore: 700, examDate: '2027-02-28' } })
  Object.assign(todaySet, { requestedCount: 20, questionIds: L2_QUESTION_IDS, stats: L2_STATS }, changes)
}
function finishL2() {
  setL2()
  solve(20, L2_WRONG)
}

/** 주소의 ?state= 로 고르는 시작 상태 (화면설계 3-2) */
const scenarios: Record<string, () => void> = {
  skipped: () => setL1(SKIPPED),
  done: () => {
    setL1(SKIPPED)
    solve(20, L1_WRONG)
  },
  l2: () => setL2(),
  solving: () => {
    setL2()
    solve(12)
  },
  noweak: () => {
    setL2({ stats: { ...L2_STATS, 전치사: [12, 10], 접속사: [9, 8] } })
    analysisMock.kind = 'NO_LOW_TYPE'
  },
  short: () => setL2({ questionIds: L2_QUESTION_IDS.slice(0, 15) }),
  empty: () => setL2({ questionIds: [] }),
  // 분석 칸과 개념 자료 (화면설계 3-2, 3-4)
  l2done: finishL2,
  pending: () => {
    finishL2()
    analysisMock.pendingLeft = Infinity
  },
  fallback: () => {
    finishL2()
    me.aiConsent = false
    // AI를 부르지 않으므로 기다리지 않는다 (D04)
    Object.assign(analysisMock, { kind: 'RULE', pendingLeft: 0 })
  },
  lesson: () => {
    setL2()
    analysisMock.lessons = [SAMPLE_LESSON]
  },
  // 콘텐츠 관리 (화면설계 3-8)
  rights: () => stopPermission(24),
  fewlearners: () => {
    stock.activeLearnerCount = 4
  },
}

/** 가짜 서버를 켤 때마다 처음부터 시작한다. 모르는 이름이면 목표를 정하기 전의 L1이다. */
export function startScenario(name: string | null) {
  results.clear()
  reviewResults.clear()
  wordResults.clear()
  resetContent()
  resetAnalysis()
  setL1(null)
  scenarios[name ?? '']?.()
}
