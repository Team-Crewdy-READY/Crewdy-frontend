import type { Plan } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'

const FIRST_SET_MIN = 20
/** L1은 수요일에 가입해 오늘을 빼고 나흘이 남는다 (가상데이터 6-1) */
const DAYS_AFTER_TODAY = 4

function getPlan(): Plan {
  const chosen = me.goal?.dailyCount ?? null
  const dailyCount = chosen ?? 20
  return {
    weekStart: '2027-01-11',
    dailyCount,
    chosenByLearner: chosen !== null,
    decidedBy: 'RULE',
    focusTypes: [],
    wordCount: 10,
    // shortcut: 푼 수를 세지 않는다. 홈에서 이번 주 목표를 보일 때 study.ts의 답과 잇는다 (#67)
    countedThisWeek: 0,
    // 첫 세트는 최소 20문제다 (기획안 5-1)
    targetThisWeek: Math.max(FIRST_SET_MIN, dailyCount) + dailyCount * DAYS_AFTER_TODAY,
    achievementRate: 0,
    lastWeek: null,
    comment: { status: 'FALLBACK', message: '이번 주는 여러 유형을 고르게 풀어요.', tips: [] },
  }
}

export const planHandlers: MockHandler[] = [{ method: 'GET', path: '/api/me/plan', handle: getPlan }]
