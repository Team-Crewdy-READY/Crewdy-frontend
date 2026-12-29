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
