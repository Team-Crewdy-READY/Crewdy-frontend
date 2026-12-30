import type { Goal } from './types'

const DAY_MS = 86_400_000

/** "시험까지 46일". 시험일이 없거나 지났으면 null이다. today는 서버가 준 오늘 날짜다 */
export function examLabel(goal: Goal | null, today: string) {
  if (!goal?.examDate) return null
  const daysLeft = (Date.parse(goal.examDate) - Date.parse(today)) / DAY_MS
  if (daysLeft < 0) return null
  return daysLeft === 0 ? '오늘이 시험일이에요' : `시험까지 ${daysLeft}일`
}
