import { beforeEach, expect, test, vi } from 'vitest'
import { openTodayStudy, submitAnswer } from '@/features/learning/api'
import { findAnswerKeys } from '@/features/learning/answerKeys'

const realFetch = globalThis.fetch
beforeEach(async () => {
  // 답은 메모리에 남으므로 테스트마다 새로 연다
  globalThis.fetch = realFetch
  vi.resetModules()
  const { installMockServer } = await import('./server')
  installMockServer(0)
})

test('[개발규칙 1-1] 답을 내기 전 응답에는 정답·해설·해석·유형의 칸이 없다', async () => {
  const set = await openTodayStudy()
  expect(set.items).toHaveLength(20)
  expect(findAnswerKeys(set)).toEqual([])
  expect(set.typeReasons.reduce((sum, reason) => sum + reason.picked, 0)).toBe(20)
  for (const item of set.items) {
    expect(Object.keys(item).sort()).toEqual(['choices', 'excluded', 'group', 'itemId', 'part', 'result', 'sentence'])
    expect(item.result).toBeNull()
  }
})

test('[가상데이터 7장] L1이 Q014에서 A를 고르면 문서의 결과가 오고, 그 문제에만 들어간다', async () => {
  const { items } = await openTodayStudy()
  const itemId = items.find((item) => item.sentence.startsWith('Expense reports'))!.itemId
  const result = await submitAnswer({ itemId, choice: 'A', elapsedMs: 25_000 })
  expect(result).toEqual({
    answerId: 100014, choice: 'A', correct: false, answer: 'D', type: '전치사', cause: 'TRAP',
    elapsedMs: 25000, source: 'PARTNER',
    explanation: '그때까지 한 번 끝내는 일의 기한에는 by를 쓴다.',
    choiceReasons: { A: '그때까지 계속되는 일에 쓴다', B: '셋 이상의 사람이나 사물 사이에 쓴다', C: '길이나 선을 따라 움직일 때 쓴다' },
    translation: '경비 보고서는 월말까지 제출해야 한다.', nextReviewDate: '2027-01-14',
  })
  const after = await openTodayStudy()
  expect(after.items.filter((item) => item.result).map((item) => item.itemId)).toEqual([itemId])
})

test('[API명세서 3-2] 같은 답은 처음 결과, 다른 답은 409, 없는 문제는 404, 없는 보기는 400', async () => {
  const first = await submitAnswer({ itemId: 1001, choice: 'DONT_KNOW', elapsedMs: null })
  expect(first).toMatchObject({ correct: false, cause: null })
  expect(await submitAnswer({ itemId: 1001, choice: 'DONT_KNOW', elapsedMs: 900 })).toEqual(first)
  await expect(submitAnswer({ itemId: 1001, choice: 'D', elapsedMs: null })).rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' })
  await expect(submitAnswer({ itemId: 9999, choice: 'A', elapsedMs: null })).rejects.toMatchObject({ status: 404 })
  await expect(submitAnswer({ itemId: 9999, choice: 'Z' as 'A', elapsedMs: null })).rejects.toMatchObject({ status: 400, fields: [{ name: 'choice' }] })
})

test('[가상데이터 6-1] L1의 답 여덟 개에 문서의 틀린 원인이 붙는다', async () => {
  const cases = [
    ["Ms. Harlow's", 'D', 8000, 'RUSHED'],
    ['The revised brochure', 'C', 25000, 'TRAP'],
    ['By the time', 'DONT_KNOW', 25000, null],
    ['Visitors are asked', 'D', 25000, 'UNKNOWN'],
    ['the printer was', 'A', 25000, 'TRAP'],
    ['The new policy', 'B', 25000, 'VOCA'],
  ] as const
  const { items } = await openTodayStudy()
  for (const [text, choice, elapsedMs, cause] of cases) {
    const { itemId } = items.find((item) => item.sentence.includes(text))!
    expect((await submitAnswer({ itemId, choice, elapsedMs })).cause, text).toBe(cause)
  }
})
