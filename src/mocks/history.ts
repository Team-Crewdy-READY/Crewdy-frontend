import type { Cause, Plan } from '@/features/learning/types'

/** 오늘 전까지의 기록. 원본은 가상데이터 5·6장이고, 오늘 푼 답은 progress.ts와 plan.ts가 더한다. */
interface History {
  /** 지난주가 끝났을 때 유형마다 푼 수와 맞힌 수 */
  lastWeekStats: Record<string, [solved: number, correct: number]>
  /** 숨긴 문제도 센 첫 풀이 수 */
  firstAnswers: number
  level: number
  causes: Partial<Record<Cause, number>>
  week: { solved: number; correct: number; wrong: number; excluded: number; reviewed: number; words: number; seconds: number }
  studyDates: string[]
  /** 이번 주에 오늘보다 앞선 날의 목표 인정량과 일별 목표 문제 수의 합 */
  counted: number
  target: number
  lastWeek: Plan['lastWeek']
  /** 오늘 복습 다섯 개 말고 남은 수 */
  restReviews: number
  /** 계획을 만든 뒤 약한 유형이 바뀌었을 때만 적는다. 계획은 목표를 바꾸기 전에는 그대로다 (기획안 5-10) */
  focusTypes?: string[]
}

export const L1: History = {
  lastWeekStats: {},
  firstAnswers: 0,
  level: 3,
  causes: {},
  week: { solved: 0, correct: 0, wrong: 0, excluded: 0, reviewed: 0, words: 0, seconds: 0 },
  studyDates: [],
  counted: 0,
  target: 0,
  lastWeek: null,
  restReviews: 0,
}

export const L2: History = {
  lastWeekStats: {
    품사: [5, 4], '문장 구조': [5, 4], 시제: [5, 2], 준동사: [5, 4], 전치사: [5, 2], 접속사: [5, 3], '문맥 어휘': [5, 4], '관용 표현': [5, 4],
  },
  firstAnswers: 84,
  level: 5,
  causes: { TRAP: 10, UNKNOWN: 6, RUSHED: 2, VOCA: 2, GRAMMAR: 1, CONCEPT: 1 },
  week: { solved: 44, correct: 33, wrong: 10, excluded: 1, reviewed: 5, words: 10, seconds: 1218 },
  studyDates: ['2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12'],
  counted: 34,
  target: 40,
  lastWeek: { counted: 40, target: 80, achievementRate: 50 },
  restReviews: 14,
}

/** L2가 Q113, Q115, Q153, Q155, Q156, Q167, Q168, Q170, Q172를 맞혔다고 본다. 약한 유형이 없는 상태에 쓴다 */
export const L2_NO_WEAK: History = {
  ...L2,
  lastWeekStats: { ...L2.lastWeekStats, 전치사: [5, 3], 접속사: [5, 4] },
  causes: { TRAP: 6, UNKNOWN: 3, RUSHED: 2, VOCA: 2, GRAMMAR: 1 },
  week: { ...L2.week, correct: 40, wrong: 3 },
  restReviews: 6,
}

/** L2가 01-13에 여섯 문제를 맞힌 뒤 (가상데이터 6-6) */
export const L2_NEXT_DAY: History = {
  ...L2,
  firstAnswers: 90,
  week: { ...L2.week, solved: 50, correct: 39, seconds: 1368 },
  studyDates: [...L2.studyDates, '2027-01-13'],
  counted: 40,
  target: 60,
  focusTypes: ['전치사'],
  // 01-14가 복습일인 네 개가 더해진다. 오래된 것부터라 오늘 복습 다섯 개는 그대로다
  restReviews: 18,
}

/** 이번 주 월요일에 가입해 견줄 지난주가 없다 */
export const L3: History = {
  ...L1,
  firstAnswers: 40,
  level: 5,
  causes: { TRAP: 2, VOCA: 2, UNKNOWN: 1, RUSHED: 1, GRAMMAR: 1 },
  week: { solved: 40, correct: 32, wrong: 8, excluded: 0, reviewed: 4, words: 0, seconds: 1043 },
  studyDates: ['2027-01-11', '2027-01-12'],
  counted: 40,
  target: 40,
}

/** scenarios.ts가 상태마다 바꾼다 */
let current = L1
export const setHistory = (history: History) => {
  current = history
}
export const getHistory = () => current
