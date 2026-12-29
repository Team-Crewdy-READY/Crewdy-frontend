import type { Progress } from '@/features/learning/types'
import type { MockHandler } from './handler'
import { questions } from './questions'
import { todaySet } from './study'

/** 오늘 세트를 만들 때의 값이다. 나머지 칸은 내 학습 현황(#70)에서 더한다. */
const getProgress = (): Progress => ({
  types: [...new Set(questions.map((question) => question.type))].map((type) => ({ part: 5, type, solved: todaySet.stats[type]?.[0] ?? 0 })),
  minSolved: 5,
})

export const progressHandlers: MockHandler[] = [{ method: 'GET', path: '/api/me/progress', handle: getProgress }]
