import type { Progress, StudySet, TypeReason } from './types'

/** 세트를 만들 때 담은 문제 수. 나중에 숨긴 문제가 빠지는 items의 수와 다를 수 있다. */
export const madeCount = (set: StudySet) => set.typeReasons.reduce((sum, { picked }) => sum + picked, 0)

export function todayState({ items }: StudySet) {
  // 빈 배열은 "모두 풀었음"도 참이라 먼저 본다
  if (items.length === 0) return { kind: 'empty' } as const
  // 채점 제외는 맞힘과 틀림에 넣지 않는다 (D-042)
  const graded = items.filter((item) => !item.excluded)
  const done = graded.filter((item) => item.result).length
  const counts = { done, total: graded.length, left: graded.length - done }
  if (counts.left === 0) return { kind: 'done', ...counts, correct: graded.filter((item) => item.result?.correct).length } as const
  return { kind: done > 0 ? 'solving' : 'ready', ...counts } as const
}

/** 5~9문제를 푼 유형은 약한 유형이라고 부르지 않는다 (D-045) */
export const weakLabel = ({ solved }: TypeReason) => (solved >= 10 ? '약한 유형' : '더 확인해 볼 유형')

/** 정답률이 낮은 유형이 하나도 없을 때의 까닭 */
export const noWeakMessage = ({ types, minSolved }: Progress) =>
  types.some(({ solved }) => solved >= minSolved)
    ? '정답률이 낮은 유형이 없어 여러 유형을 고르게 넣었어요'
    : '아직 약한 유형을 찾는 중이에요. 여러 유형을 고르게 넣었어요'
