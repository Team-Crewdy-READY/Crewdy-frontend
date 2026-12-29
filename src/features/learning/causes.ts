import type { Cause } from './types'

export const causeLabels: Record<Cause, string> = {
  TRAP: '함정 보기',
  UNKNOWN: '알 수 없음',
  RUSHED: '서두름',
  VOCA: '어휘',
  GRAMMAR: '문법',
  CONCEPT: '개념 부족',
}

/** 원인이 붙은 오답이 이보다 적으면 틀린 원인 칸을 숨긴다 (기획안 5-5) */
export const MIN_CAUSES = 5

const withSubject = (label: string) => `${label}${(label.charCodeAt(label.length - 1) - 0xac00) % 28 > 0 ? '이' : '가'}`

/** 오늘 결과의 틀린 원인. 5개보다 적으면 null이다. 가장 많은 원인이 여럿이면 함께 적는다 */
export function topCauseText(causes: Cause[]) {
  if (causes.length < MIN_CAUSES) return null
  const counts = (Object.keys(causeLabels) as Cause[]).map((cause) => ({ cause, count: causes.filter((one) => one === cause).length }))
  const most = Math.max(...counts.map(({ count }) => count))
  const top = counts.filter(({ count }) => count === most).map(({ cause }) => causeLabels[cause])
  return `${withSubject(top.join(', '))} ${most}${top.length === 1 ? '개로 가장 많아요' : '개씩 있어요'}`
}
