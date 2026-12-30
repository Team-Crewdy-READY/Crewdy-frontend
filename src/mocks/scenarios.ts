import type { Me } from '@/features/account/types'
import type { Choice } from '@/features/learning/types'
import { me } from './account'
import { analysisMock, resetAnalysis, SAMPLE_LESSON } from './analysis'
import { resetContent, stock, stopPermission } from './content'
import { L1, L2, L2_NEXT_DAY, L2_NO_WEAK, L3, setHistory } from './history'
import { reviewResults } from './reviews'
import { L1_QUESTION_IDS, results, solve, todaySet } from './study'
import { wordResults } from './words'

/** 가상데이터 4장의 L2가 오늘 세트를 열었을 때, 푸는 순서 */
const L2_QUESTION_IDS = [21, 14, 18, 11, 4, 22, 15, 1, 19, 12, 23, 16, 2, 20, 13, 6, 24, 17, 10, 3]
/** 가상데이터 6-2: 유형마다 L2가 푼 수와 맞힌 수 */
const L2_STATS = {
  품사: [9, 7], '문장 구조': [9, 8], 시제: [20, 15], 준동사: [8, 7], 전치사: [12, 5], 접속사: [9, 4], '문맥 어휘': [8, 7], '관용 표현': [8, 7],
} satisfies typeof todaySet.stats
/** 가상데이터 4장의 L3 */
const L3_QUESTION_IDS = [21, 14, 7, 18, 4, 22, 15, 8, 19, 12, 5, 16, 9, 2, 20, 13, 6, 24, 10, 3]
const L3_STATS = {
  품사: [5, 4], '문장 구조': [5, 3], 시제: [5, 4], 준동사: [5, 5], 전치사: [5, 4], 접속사: [5, 4], '문맥 어휘': [5, 3], '관용 표현': [5, 5],
} satisfies typeof todaySet.stats
/** 가상데이터 6-6: L2가 01-13에 여섯 문제를 맞힌 뒤. 남은 본문 18개가 모두 01-14의 세트가 된다 */
const NEXT_DAY_SET = {
  questionIds: [...L2_QUESTION_IDS.slice(6), 5, 7, 8, 9],
  stats: { ...L2_STATS, '문장 구조': [10, 9], 준동사: [9, 8], 전치사: [13, 6], 접속사: [10, 5], '문맥 어휘': [9, 8], '관용 표현': [9, 8] },
} satisfies Partial<typeof todaySet>
/** 가상데이터 6-1: L1이 틀리는 답. 나머지는 모두 맞힌다 */
const L1_WRONG: Record<number, [Choice, number?]> = { 2: ['D', 8_000], 3: ['C'], 9: ['DONT_KNOW'], 11: ['D'], 14: ['A'], 16: ['A'], 22: ['B'] }
/** L2가 약한 두 유형에서 하나씩 틀린다. 나머지는 모두 맞힌다 */
const L2_WRONG: Record<number, [Choice, number?]> = { 14: ['A'], 16: ['A'] }

const L1_ME: Partial<Me> = { accountId: 1, name: '김토익', aiConsent: true, today: '2027-01-13', goal: null }
const SKIPPED = { targetScore: null, examDate: null, dailyCount: null }

function setL1(goal: Me['goal']) {
  setHistory(L1)
  Object.assign(me, L1_ME, { goal })
  Object.assign(todaySet, { requestedCount: 20, questionIds: L1_QUESTION_IDS, stats: {}, openNextDay: null })
}
function setL2(changes: Partial<typeof todaySet> = {}) {
  setHistory(L2)
  Object.assign(me, { accountId: 2, name: '이연습', aiConsent: true, today: '2027-01-13', goal: { ...SKIPPED, targetScore: 700, examDate: '2027-02-28' } })
  Object.assign(todaySet, { requestedCount: 20, questionIds: L2_QUESTION_IDS, stats: L2_STATS, openNextDay: null }, changes)
}
function setL2NextDay() {
  setL2(NEXT_DAY_SET)
  setHistory(L2_NEXT_DAY)
  me.today = '2027-01-14'
  results.clear()
  reviewResults.clear()
  wordResults.clear()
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
  l3: () => {
    setHistory(L3)
    Object.assign(me, { accountId: 3, name: '박하루', aiConsent: false, goal: { ...SKIPPED, targetScore: 750 } })
    Object.assign(todaySet, { questionIds: L3_QUESTION_IDS, stats: L3_STATS })
    Object.assign(analysisMock, { kind: 'RULE', pendingLeft: 0 })
  },
  // 자정 (검증시나리오 4장). closed는 여섯 문제를 풀고 자정이 지난 화면이라 새 답을 내면 01-14로 넘어간다
  closed: () => {
    setL2()
    solve(6)
    todaySet.openNextDay = setL2NextDay
  },
  nextday: setL2NextDay,
  solving: () => {
    setL2()
    solve(12)
  },
  noweak: () => {
    setL2({ stats: { ...L2_STATS, 전치사: [12, 10], 접속사: [9, 8] } })
    setHistory(L2_NO_WEAK)
    analysisMock.kind = 'RULE'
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
