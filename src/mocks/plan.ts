import type { Plan } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'
import { getHistory } from './history'
import { byLowest, getTypes } from './progress'
import { results, todaySet } from './study'

const FIRST_SET_MIN = 20
const WEEK = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17']

function getPlan(): Plan {
  const { counted, target, firstAnswers, lastWeek, focusTypes: plannedTypes } = getHistory()
  const chosen = me.goal?.dailyCount ?? null
  const dailyCount = chosen ?? 20
  // 첫 세트는 최소 20문제다 (기획안 5-1). 이미 만든 세트의 문제 수는 목표를 바꿔도 그대로다
  const targetToday = firstAnswers === 0 && results.size === 0 ? Math.max(FIRST_SET_MIN, dailyCount) : todaySet.requestedCount
  // 오늘 전의 약한 유형. L2는 01-12 학습 뒤 목표를 바꿔 계획을 다시 만들었다 (가상데이터 6-2)
  const focusTypes = plannedTypes ?? getTypes([]).filter(({ weak }) => weak).sort(byLowest).map(({ type }) => type)
  const notOffered = todaySet.requestedCount - todaySet.questionIds.length
  const countedThisWeek = counted + results.size
  const targetThisWeek = target + targetToday + dailyCount * WEEK.filter((date) => date > me.today).length - notOffered
  return {
    weekStart: WEEK[0]!,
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
