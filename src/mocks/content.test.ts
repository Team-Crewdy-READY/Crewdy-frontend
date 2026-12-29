import { beforeEach, expect, test } from 'vitest'
import { changeQuestionStatus, getQuestion, getQuestions, getQuestionStock } from '@/features/content/api'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  installMockServer(0)
})

const hide = { status: 'HIDDEN', reasonCode: 'WRONG_ANSWER', reason: '보기 두 개가 정답이 됨' } as const
const publish = { status: 'PUBLISHED', reason: '확인함' } as const

test('[FR-CNT-004] 문제 목록은 최근 등록순이고 쪽을 넘기고 정답·해설이 없다', async () => {
  const first = await getQuestions({})
  expect(first.items).toHaveLength(20)
  expect(first.items[0]?.code).toBe('FAKE-0024')
  expect(first.hasNext).toBe(true)
  expect(await getQuestions({ page: 1 })).toMatchObject({ page: 1, hasNext: false, items: { length: 4 } })
  for (const item of first.items) {
    expect(Object.keys(item).sort()).toEqual(['code', 'level', 'openReportCount', 'part', 'questionId', 'sentence', 'source', 'status', 'type'])
  }
})

test('[FR-CNT-004] 유형과 상태로 거른다', async () => {
  const { items } = await getQuestions({ part: 5, type: '전치사' })
  expect(items.length).toBeGreaterThan(0)
  expect(items.every(({ type }) => type === '전치사')).toBe(true)
  expect((await getQuestions({ part: 6 })).items).toEqual([])
  expect((await getQuestions({ status: 'HIDDEN' })).items).toEqual([])
  await expect(getQuestions({ part: 8, status: 'DRAFT' as 'HIDDEN' })).rejects.toMatchObject({ status: 400, fields: [{ name: 'part' }, { name: 'status' }] })
})

test('[API명세서 8-1] 숨기고 다시 공개하면 버전이 하나씩 늘고, 이미 그 상태면 409다', async () => {
  expect(await changeQuestionStatus({ questionId: 1, change: hide })).toMatchObject({
    status: 'HIDDEN', version: 2, hidden: { reasonCode: 'WRONG_ANSWER', reason: '보기 두 개가 정답이 됨' },
  })
  await expect(changeQuestionStatus({ questionId: 1, change: hide })).rejects.toMatchObject({ status: 409, code: 'INVALID_QUESTION_STATUS' })
  expect((await getQuestion(1)).version).toBe(2)
  expect((await getQuestions({ status: 'HIDDEN' })).items.map(({ questionId }) => questionId)).toEqual([1])
  expect(await changeQuestionStatus({ questionId: 1, change: publish })).toMatchObject({ status: 'PUBLISHED', version: 3, hidden: null })
})

test('[API명세서 8-1] 이유가 없거나 200자를 넘으면 400, 없는 문제는 404다', async () => {
  const send = (change: object, questionId = 1) => changeQuestionStatus({ questionId, change: change as typeof hide })
  await expect(send({ status: 'HIDDEN', reason: ' ' })).rejects.toMatchObject({ status: 400, fields: [{ name: 'reasonCode' }, { name: 'reason' }] })
  await expect(send({ ...hide, reason: '가'.repeat(201) })).rejects.toMatchObject({ status: 400 })
  await expect(send({ ...publish, reasonCode: 'OTHER' })).rejects.toMatchObject({ status: 400, fields: [{ name: 'reasonCode' }] })
  await expect(send(hide, 999)).rejects.toMatchObject({ status: 404 })
  expect((await send({ ...hide, reason: '가'.repeat(200) })).status).toBe('HIDDEN')
})

test('[API명세서 8-1] 허락이 중지된 문제는 다시 공개할 수 없다', async () => {
  startScenario('rights')
  expect(await getQuestion(24)).toMatchObject({ status: 'HIDDEN', permissionStatus: 'STOPPED' })
  await expect(changeQuestionStatus({ questionId: 24, change: publish })).rejects.toMatchObject({ status: 409 })
})

test('[가상데이터 6-4] 안 푼 문제 수는 40칸 648개이고, 학습한 사람이 5명보다 적으면 평균이 모두 null이다', async () => {
  const { activeLearnerCount, items } = await getQuestionStock()
  expect(activeLearnerCount).toBe(24)
  expect(items).toHaveLength(40)
  expect(items.reduce((sum, { publishedCount }) => sum + publishedCount, 0)).toBe(648)
  expect(items).toContainEqual({ part: 5, type: '전치사', level: 3, publishedCount: 40, lowUnsolvedAverage: 2 })
  startScenario('fewlearners')
  expect((await getQuestionStock()).items.every(({ lowUnsolvedAverage }) => lowUnsolvedAverage === null)).toBe(true)
})
