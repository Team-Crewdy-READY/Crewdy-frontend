import type { Plan } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'
import { getHistory } from './history'
import { results, todaySet } from './study'

const FIRST_SET_MIN = 20
/** 오늘은 수요일이라 나흘이 남는다 */
const DAYS_AFTER_TODAY = 4

function getPlan(): Plan {
  const { counted, target, firstAnswers, lastWeek } = getHistory()
  const chosen = me.goal?.dailyCount ?? null
  const dailyCount = chosen ?? 20
  // 첫 세트는 최소 20문제다 (기획안 5-1). 이미 만든 세트의 문제 수는 목표를 바꿔도 그대로다
  const targetToday = firstAnswers === 0 && results.size === 0 ? Math.max(FIRST_SET_MIN, dailyCount) : todaySet.requestedCount
  // 오늘 전의 약한 유형. L2는 01-12 학습 뒤 목표를 바꿔 계획을 다시 만들었다 (가상데이터 6-2)
  // shortcut: 약한 유형이 둘을 넘지 않아 가장 낮은 둘을 고르지 않는다. L3나 새 기록을 더할 때 고른다
  const focusTypes = Object.entries(todaySet.stats)
    .filter(([, [solved, correct]]) => solved >= 10 && correct / solved < 0.7)
    .map(([type]) => type)
  const notOffered = todaySet.requestedCount - todaySet.questionIds.length
  const countedThisWeek = counted + results.size
  const targetThisWeek = target + targetToday + dailyCount * DAYS_AFTER_TODAY - notOffered
  return {
    weekStart: '2027-01-11',
    dailyCount,
    chosenByLearner: chosen !== null,
    decidedBy: 'RULE',
    focusTypes: focusTypes.map((type) => ({ part: 5, type })),
    wordCount: 10,
    countedThisWeek,
    targetThisWeek,
    achievementRate: targetThisWeek === 0 ? null : Math.round((countedThisWeek / targetThisWeek) * 100),
    lastWeek,
    comment: {
      status: 'FALLBACK',
      message: focusTypes.length ? `이번 주는 ${focusTypes.join(', ')}에 집중해요.` : '이번 주는 여러 유형을 고르게 풀어요.',
      tips: [],
    },
  }
}

export const planHandlers: MockHandler[] = [{ method: 'GET', path: '/api/me/plan', handle: getPlan }]
