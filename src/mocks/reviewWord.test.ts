import { beforeEach, expect, test } from 'vitest'
import { getTodayReviews, getWords, openTodayWords, submitAnswer, submitReview, submitWord } from '@/features/learning/api'
import { findAnswerKeys } from '@/features/learning/answerKeys'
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
  expect(findAnswerKeys([await getTodayReviews(), await openTodayWords()])).toEqual([])
  for (const item of (await getTodayReviews()).items) {
    expect(Object.keys(item).sort()).toEqual(['choices', 'group', 'nextReviewDate', 'part', 'reviewId', 'round', 'sentence'])
  }
  for (const item of (await openTodayWords()).items) {
    expect(Object.keys(item).sort()).toEqual(['choices', 'itemId', 'result', 'word'])
    expect(item.result).toBeNull()
  }
})

test('[기획안 5-6] 새 단어를 맞히면 7일 뒤, 복습 단어를 맞히면 3일 뒤, 틀리면 내일이다', async () => {
  expect(await submitWord({ itemId: 204, choice: 'D', elapsedMs: 6000 })).toEqual({
    choice: 'D', correct: true, answer: 'D', wordId: 11, meaning: '일시적인',
    example: 'This is only a temporary office.', exampleMeaning: '이곳은 일시적인 사무실일 뿐이다.', nextReviewDate: '2027-01-20',
  })
  expect((await submitWord({ itemId: 201, choice: 'D', elapsedMs: 6000 })).nextReviewDate).toBe('2027-01-16')
  expect((await submitWord({ itemId: 202, choice: 'B', elapsedMs: 6000 })).nextReviewDate).toBe('2027-01-14')
  expect((await openTodayWords()).items.filter(({ result }) => result).map(({ itemId }) => itemId)).toEqual([201, 202, 204])
})

test('[API명세서 1-6] 다른 학습자의 문제, 복습, 단어 번호는 없는 번호와 똑같은 404다', async () => {
  startScenario(null)
  const send = [
    (id: number) => submitAnswer({ itemId: id, choice: 'A', elapsedMs: null }),
    (id: number) => submitReview({ reviewId: id, round: 1, choice: 'A', elapsedMs: null }),
    (id: number) => submitWord({ itemId: id, choice: 'A', elapsedMs: null }),
  ]
  // L2의 번호를 L1이 보낸다
  for (const [index, id] of [2001, 20130, 201].entries()) {
    const missing = await send[index]!(99_999).catch((error: unknown) => error)
    expect(missing).toMatchObject({ status: 404, code: 'NOT_FOUND' })
    await expect(send[index]!(id)).rejects.toEqual(missing)
  }
})

test('[API명세서 7-2] 어휘의 다른 답은 409, 없는 문제는 404, "모르겠어요"는 400이다', async () => {
  const first = await submitWord({ itemId: 201, choice: 'A', elapsedMs: null })
  expect(await submitWord({ itemId: 201, choice: 'A', elapsedMs: 100 })).toEqual(first)
  await expect(submitWord({ itemId: 201, choice: 'D', elapsedMs: null })).rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' })
  await expect(submitWord({ itemId: 101, choice: 'D', elapsedMs: null })).rejects.toMatchObject({ status: 404 })
  await expect(submitWord({ itemId: 201, choice: 'DONT_KNOW' as 'A', elapsedMs: null })).rejects.toMatchObject({ status: 400 })
})

test('[API명세서 1-2, 7-1] 단어 카드는 등록한 순서로 나오고, 끝을 지난 쪽은 비어 있고, 음수 쪽은 400이다', async () => {
  const { items, hasNext } = await getWords(0)
  expect(items).toHaveLength(20)
  expect(hasNext).toBe(false)
  expect(items[0]).toEqual({ wordId: 1, word: 'invoice', meaning: '청구서', example: 'Please send the invoice by email.', exampleMeaning: '청구서를 이메일로 보내 주세요.' })
  expect(await getWords(1)).toEqual({ items: [], page: 1, hasNext: false })
  await expect(getWords(-1)).rejects.toMatchObject({ status: 400 })
})

test('시작 상태를 다시 고르면 낸 답이 지워진다', async () => {
  await submitWord({ itemId: 201, choice: 'A', elapsedMs: null })
  startScenario('l2')
  expect((await openTodayWords()).items.every(({ result }) => result === null)).toBe(true)
})
