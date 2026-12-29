import type { Cause, Plan } from '@/features/learning/types'
import { me } from './account'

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
}

const L1: History = {
  lastWeekStats: {},
  firstAnswers: 0,
  level: 3,
  causes: {},
  week: { solved: 0, correct: 0, wrong: 0, excluded: 0, reviewed: 0, words: 0, seconds: 0 },
  studyDates: [],
  counted: 0,
  target: 0,
  lastWeek: null,
}

const L2: History = {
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
}

export const getHistory = () => (me.accountId === 2 ? L2 : L1)
