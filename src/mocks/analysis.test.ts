import { beforeEach, expect, test } from 'vitest'
import { getAnalysis } from '@/features/ai/api'
import { getTodayLessons, openTodayStudy, submitAnswer } from '@/features/learning/api'
import { me } from './account'
import { analysisMock } from './analysis'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  history.replaceState(null, '', '/')
  installMockServer(0)
})

const NONE = { status: 'NONE', date: null, summary: null, points: [] }
const PENDING = { status: 'PENDING', date: '2027-01-13', summary: null, points: [] }

/** 기다림 두 번을 지나 끝난 분석 */
async function getFinished() {
  expect([await getAnalysis(), await getAnalysis()]).toEqual([PENDING, PENDING])
  return getAnalysis()
}

test('L1은 세트를 마쳐도 5문제 이상 푼 유형이 없어 분석이 없다', async () => {
  expect(await getAnalysis()).toEqual(NONE)
  startScenario('done')
  expect(await getAnalysis()).toEqual(NONE)
})

test('[가상데이터 6-5] 오늘 세트를 다 풀기 전에는 어제 분석이고, 마지막 답을 내면 기다린 뒤 오늘 분석이 된다', async () => {
  startScenario('solving')
  const left = (await openTodayStudy()).items.filter(({ result }) => !result)
  for (const { itemId } of left) {
    expect(await getAnalysis()).toMatchObject({ status: 'READY', date: '2027-01-12', points: [{ type: '전치사', wrongAnswerIds: [] }] })
    await submitAnswer({ itemId, choice: 'DONT_KNOW', elapsedMs: 9_000 })
  }
  expect(await getFinished()).toMatchObject({ status: 'READY', date: '2027-01-13', points: [{ type: '전치사' }, { type: '접속사' }] })
})

test('오늘 분석의 틀린 답 번호는 오늘 세트에서 그 유형을 틀린 답이다', async () => {
  startScenario('l2done')
  const { points } = await getFinished()
  const { items } = await openTodayStudy()
  const wrongIds = (type: string) => items.flatMap(({ result }) => (result && result.type === type && !result.correct ? [result.answerId] : []))
  expect(wrongIds('전치사')).toHaveLength(1)
  expect(points.map(({ type, lesson, wrongAnswerIds }) => [type, lesson, wrongAnswerIds])).toEqual([
    ['전치사', null, wrongIds('전치사')],
    ['접속사', null, wrongIds('접속사')],
  ])
})

test('[D04] AI에 동의하지 않으면 기다리지 않고 푼 수와 맞힌 수가 든 정해진 문장이 나온다', async () => {
  startScenario('fallback')
  expect(me.aiConsent).toBe(false)
  expect(await getAnalysis()).toMatchObject({
    status: 'FALLBACK',
    date: '2027-01-13',
    summary: '전치사 15문제 중 7개를 맞혔어요. 이 유형부터 살펴보세요.',
    points: [{ type: '전치사', finding: '15문제 중 7개를 맞혔어요.' }, { type: '접속사', finding: '12문제 중 6개를 맞혔어요.' }],
  })
  startScenario('l2')
  expect(me.aiConsent).toBe(true)
})

test('낮은 유형이 없으면 할 일이 비고, pending은 계속 기다린다', async () => {
  startScenario('noweak')
  expect(await getAnalysis()).toMatchObject({ status: 'FALLBACK', points: [] })
  startScenario('pending')
  for (let count = 0; count < 12; count++) expect(await getAnalysis()).toEqual(PENDING)
})

test('개념 자료는 평소에 없고 lesson 상태에서만 하나 있다', async () => {
  startScenario('l2')
  expect(await getTodayLessons()).toEqual({ items: [] })
  startScenario('lesson')
  expect(await getTodayLessons()).toMatchObject({ items: [{ type: '전치사', title: '시간 전치사' }] })
  expect(await getAnalysis()).toMatchObject({ points: [{ type: '전치사', lesson: { lessonId: 7, title: '시간 전치사' } }] })
  startScenario('l2')
  expect(await getTodayLessons()).toEqual({ items: [] })
})

test('?mock=error&api= 로 분석만 오류로 만들 수 있다', async () => {
  history.replaceState(null, '', '/?mock=error&api=/api/me/analysis')
  await expect(getAnalysis()).rejects.toMatchObject({ status: 500 })
  expect(await getTodayLessons()).toEqual({ items: [] })
})

test('[D-095] 세트를 마치기 전에 동의를 끄면 지난 AI 분석은 남고, 마친 뒤에는 기본 분석이다', async () => {
  startScenario('l2')
  me.aiConsent = false
  expect((await getAnalysis()).status).toBe('READY')
  // 마친 세트의 AI 글을 받은 뒤에 끄면 그 글이 남는다
  startScenario('l2done')
  analysisMock.pendingLeft = 0
  expect((await getAnalysis()).status).toBe('READY')
  me.aiConsent = false
  expect((await getAnalysis()).status).toBe('READY')
  startScenario('l2done')
  me.aiConsent = false
  expect((await getAnalysis()).status).toBe('FALLBACK')
})
