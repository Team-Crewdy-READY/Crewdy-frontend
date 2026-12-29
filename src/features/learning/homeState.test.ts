import { expect, test } from 'vitest'
import { todayState, weakLabel } from './homeState'
import type { StudyItem, StudySet, TypeReason } from './types'

const item = (correct: boolean | null, excluded = false) => ({ excluded, result: correct === null ? null : { correct } }) as StudyItem
const set = (...items: StudyItem[]) => ({ items }) as StudySet

test('[인수 조건 15] 문제가 0개면 완료가 아니라 빈 상태다', () => {
  expect(todayState(set()).kind).toBe('empty')
})

test('[D-042] 채점 제외는 맞힌 수와 전체 수에 넣지 않는다', () => {
  expect(todayState(set(item(true), item(false), item(true, true)))).toEqual({ kind: 'done', done: 2, total: 2, left: 0, correct: 1 })
})

test('[인수 조건 14] 9문제까지는 더 확인해 볼 유형, 10문제부터 약한 유형이다', () => {
  expect([9, 10].map((solved) => weakLabel({ solved } as TypeReason))).toEqual(['더 확인해 볼 유형', '약한 유형'])
})
