import { beforeEach, expect, test } from 'vitest'
import { getTodayReviews, openTodayWords } from '@/features/learning/api'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  installMockServer(0)
  startScenario('l2')
})

test('[가상데이터 6-3] L2의 오늘 복습은 문서의 순서로 다섯 개이고 나머지는 14개다', async () => {
  const { items, restCount } = await getTodayReviews()
  expect(items.map(({ reviewId, round, nextReviewDate }) => [reviewId, round, nextReviewDate])).toEqual([
    [20130, 1, '2027-01-09'], [20131, 1, '2027-01-09'], [20135, 1, '2027-01-09'], [20139, 1, '2027-01-09'], [20103, 2, '2027-01-11'],
  ])
  expect(items[0]?.sentence).toBe('Please let us know ------- by Friday.')
  expect(restCount).toBe(14)
})

test('[가상데이터 4장] L2의 어휘는 복습할 단어 셋이 먼저 오고 열 개다', async () => {
  const { date, items } = await openTodayWords()
  expect(date).toBe('2027-01-13')
  expect(items.map(({ word }) => word)).toEqual(['warehouse', 'postpone', 'renovate', 'temporary', 'reliable', 'affordable', 'vacant', 'itinerary', 'inventory', 'shipment'])
  expect(items[0]?.itemId).toBe(201)
})

test('[가상데이터 6장] L1은 복습이 없고 새 단어 열 개다', async () => {
  startScenario(null)
  expect(await getTodayReviews()).toEqual({ items: [], restCount: 0 })
  const { items } = await openTodayWords()
  expect(items.map(({ itemId }) => itemId)).toEqual([101, 102, 103, 104, 105, 106, 107, 108, 109, 110])
})

test('[개발규칙 1-1] 풀기 전 응답에는 정답·해설·유형·뜻·예문의 칸이 없다', async () => {
  for (const item of (await getTodayReviews()).items) {
    expect(Object.keys(item).sort()).toEqual(['choices', 'group', 'nextReviewDate', 'part', 'reviewId', 'round', 'sentence'])
  }
  for (const item of (await openTodayWords()).items) {
    expect(Object.keys(item).sort()).toEqual(['choices', 'itemId', 'result', 'word'])
    expect(item.result).toBeNull()
  }
})
