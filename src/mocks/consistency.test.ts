import { beforeEach, expect, test } from 'vitest'
import { getAnalysis } from '@/features/ai/api'
import { getPlan, getProgress, getTodayReviews, openTodayStudy, openTodayWords, submitAnswer, submitReview, submitWord } from '@/features/learning/api'
import type { StudySet } from '@/features/learning/types'
import { me } from './account'
import { questions } from './questions'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  installMockServer(0)
})

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0)
const solvedOf = ({ items }: StudySet) => items.filter(({ result }) => result)
const answerOf = (sentence: string) => questions.find((question) => question.sentence === sentence)!.answer

/** 남은 문제를 모두 맞힌다 */
async function solveRest() {
  for (const { itemId, sentence, result } of (await openTodayStudy()).items) {
    if (!result) await submitAnswer({ itemId, choice: answerOf(sentence), elapsedMs: 25_000 })
  }
}

const STATES = [null, 'skipped', 'done', 'l2', 'solving', 'noweak', 'short', 'empty', 'l2done', 'fallback', 'lesson', 'l3', 'closed', 'nextday']

test.each(STATES)('%s: 홈, 풀이, 현황, 계획의 숫자가 서로 맞는다', async (state) => {
  startScenario(state)
  const set = await openTodayStudy()
  const progress = await getProgress()
  const plan = await getPlan()
  const solved = solvedOf(set)

  expect(set.date).toBe(me.today)
  expect(sum(set.typeReasons.map(({ picked }) => picked))).toBe(set.items.length)
  // 추천 이유의 수는 세트를 만들 때의 값이라 오늘 푼 답을 더하면 현황과 같다
  for (const reason of set.typeReasons) {
    const today = solved.filter(({ result }) => result?.type === reason.type)
    expect(progress.types.find(({ type }) => type === reason.type)).toMatchObject({
      solved: reason.solved + today.length,
      correct: reason.correct + today.filter(({ result }) => result?.correct).length,
    })
  }
  expect(progress.correctThisWeek + progress.wrongThisWeek + progress.excludedThisWeek).toBe(progress.solvedThisWeek)
  for (const key of ['solved', 'correct'] as const) {
    expect(sum(progress.typeGroups.map((group) => group[key]))).toBe(sum(progress.types.map((type) => type[key])))
  }
  expect(sum(progress.causes.map(({ count }) => count))).toBeLessThanOrEqual(sum(progress.types.map((type) => type.solved - type.correct)))
  expect(progress.studySecondsToday).toBe(Math.round(sum(solved.map(({ result }) => result?.elapsedMs ?? 0)) / 1000))
  expect(progress.studyDates.includes(me.today)).toBe(solved.length > 0)
  // 자유 학습은 목표 인정량에 없다
  expect(plan.countedThisWeek).toBeLessThanOrEqual(progress.solvedThisWeek)
  expect(plan.achievementRate).toBe(Math.round((plan.countedThisWeek / plan.targetThisWeek) * 100))
  expect(progress.types.filter(({ weak, checkMore }) => weak && checkMore)).toEqual([])
})

test('[검증시나리오 5장] L2가 오늘 세트를 모두 맞히면 문서의 1단계 값이 된다', async () => {
  startScenario('l2')
  await solveRest()
  const progress = await getProgress()
  expect(progress).toMatchObject({ solvedThisWeek: 64, correctThisWeek: 53, studySecondsThisWeek: 1718 })
  expect(progress.types.filter(({ weak }) => weak).map(({ type, solved, correct, accuracy }) => [type, solved, correct, accuracy])).toEqual([
    ['전치사', 15, 8, 53],
    ['접속사', 12, 7, 58],
  ])
  expect(await getPlan()).toMatchObject({ countedThisWeek: 54, targetThisWeek: 140, achievementRate: 39 })
})

/** 오늘 복습을 모두 맞힌다 */
async function solveReviews() {
  const saved = []
  for (const { reviewId, round, sentence } of (await getTodayReviews()).items) {
    saved.push(await submitReview({ reviewId, round, choice: answerOf(sentence), elapsedMs: 15_000 }))
  }
  return saved.map(({ nextReviewDate }) => nextReviewDate)
}

test('[검증시나리오 5장] 복습은 복습 수와 학습 시간에만 들어가고 정답률과 푼 문제 수는 그대로다', async () => {
  startScenario('l2')
  const before = await getProgress()
  expect(await solveReviews()).toEqual(['2027-01-16', '2027-01-16', '2027-01-16', '2027-01-16', '2027-01-20'])
  expect(await getProgress()).toEqual({ ...before, reviewedThisWeek: 10, studySecondsToday: 75, studySecondsThisWeek: 1293, studyDates: [...before.studyDates, '2027-01-13'] })
})

test('L3와 01-14의 복습도 푼 날부터 다음 복습일을 센다', async () => {
  startScenario('l3')
  expect(await solveReviews()).toEqual(Array(5).fill('2027-01-16'))
  startScenario('nextday')
  expect(await solveReviews()).toEqual(['2027-01-17', '2027-01-17', '2027-01-17', '2027-01-17', '2027-01-21'])
})

test('[검증시나리오 2장] L1이 세트와 단어 열 개를 마치면 543초이고, 단어는 푼 문제 수에 들어가지 않는다', async () => {
  startScenario('done')
  for (const { itemId } of (await openTodayWords()).items) await submitWord({ itemId, choice: 'A', elapsedMs: 6_000 })
  expect(await getProgress()).toMatchObject({ solvedThisWeek: 20, wordsThisWeek: 10, studySecondsToday: 543, studySecondsThisWeek: 543, studyDates: ['2027-01-13'] })
  expect(await getPlan()).toMatchObject({ countedThisWeek: 20, achievementRate: 20 })
})

test('[가상데이터 6-2, 6-3, 6-5] L3의 값과 정해진 문장이 문서와 같다', async () => {
  startScenario('l3')
  const progress = await getProgress()
  expect(progress.types.map(({ solved, correct, change }) => [solved, correct, change])).toEqual([4, 3, 4, 5, 4, 4, 3, 5].map((correct) => [5, correct, null]))
  expect(progress.types.filter(({ checkMore }) => checkMore).map(({ type }) => type)).toEqual(['문장 구조', '문맥 어휘'])
  expect(progress.typeGroups.map(({ accuracy }) => accuracy)).toEqual([70, 90, 80, 80])
  expect(progress).toMatchObject({ solvedThisWeek: 40, correctThisWeek: 32, wrongThisWeek: 8, reviewedThisWeek: 4, studySecondsThisWeek: 1043, initialDiagnosis: { solved: 40 } })
  expect(await getPlan()).toMatchObject({ countedThisWeek: 40, targetThisWeek: 140, achievementRate: 29, focusTypes: [], lastWeek: null })
  expect((await openTodayStudy()).typeReasons.map(({ type, picked, reason }) => `${type} ${picked} ${reason}`).sort()).toEqual([
    '관용 표현 2 LESS_SOLVED', '문맥 어휘 3 LOW_ACCURACY', '문장 구조 3 LOW_ACCURACY', '시제 3 LESS_SOLVED',
    '전치사 3 LESS_SOLVED', '접속사 2 LESS_SOLVED', '준동사 2 LESS_SOLVED', '품사 2 LESS_SOLVED',
  ])
  const { items, restCount } = await getTodayReviews()
  expect([items.map(({ reviewId, round }) => [reviewId, round]), restCount]).toEqual([[[30117, 2], [30125, 1], [30127, 1], [30134, 1], [30136, 1]], 0])
  expect(await getAnalysis()).toEqual({
    status: 'FALLBACK',
    date: '2027-01-12',
    summary: '문장 구조와 문맥 어휘는 더 확인해 볼 유형이에요.',
    points: ['문장 구조', '문맥 어휘'].map((type) => ({
      part: 5, type, finding: '5문제 중 3개를 맞혔어요.', action: '틀린 문제의 해설부터 다시 읽어 보세요.', lesson: null, wrongAnswerIds: [],
    })),
  })
})

test('[검증시나리오 4장] 자정이 지나면 저장된 답은 처음 결과를 주고, 새 답은 받지 않고 01-14 세트를 연다', async () => {
  startScenario('closed')
  const before = await openTodayStudy()
  const solved = solvedOf(before)
  expect([before.date, solved.length]).toEqual(['2027-01-13', 6])
  // 응답을 받지 못한 답을 다시 보낸다. 두 번 세지 않는다
  const last = solved[5]!
  expect(await submitAnswer({ itemId: last.itemId, choice: last.result!.choice, elapsedMs: 25_000 })).toEqual(last.result)
  expect((await getProgress()).solvedThisWeek).toBe(50)

  await expect(submitAnswer({ itemId: 2007, choice: 'A', elapsedMs: 9_000 })).rejects.toMatchObject({ status: 409, code: 'SET_CLOSED' })
  const after = await openTodayStudy()
  expect([after.date, after.requestedCount, after.items.length, solvedOf(after).length]).toEqual(['2027-01-14', 20, 18, 0])
  // 어제의 화면에 남은 번호로는 오늘 세트에 답할 수 없다
  expect(after.items.map(({ itemId }) => itemId).filter((id) => before.items.some(({ itemId }) => itemId === id))).toEqual([])
  expect(await getProgress()).toMatchObject({ solvedThisWeek: 50, correctThisWeek: 39, wrongThisWeek: 10, excludedThisWeek: 1, studySecondsToday: 0 })
  // 20 × 7에서 내지 못한 2문제를 뺀다. 집중할 유형은 계획을 만든 때의 값이다
  expect(await getPlan()).toMatchObject({ countedThisWeek: 40, targetThisWeek: 138, achievementRate: 29, focusTypes: [{ type: '전치사' }] })
  expect(await getAnalysis()).toMatchObject({ status: 'READY', date: '2027-01-13', points: [{ type: '전치사' }, { type: '접속사' }] })

  startScenario('l2')
  expect((await openTodayStudy()).date).toBe('2027-01-13')
})

test('자정 전에 푼 복습은 01-14의 학습 시간과 학습한 날에 들어가지 않는다', async () => {
  startScenario('closed')
  await solveReviews()
  await expect(submitAnswer({ itemId: 2007, choice: 'A', elapsedMs: 9_000 })).rejects.toMatchObject({ code: 'SET_CLOSED' })
  const progress = await getProgress()
  expect(progress.studySecondsToday).toBe(0)
  expect(progress.studyDates).not.toContain('2027-01-14')
  expect((await getTodayReviews()).items).toHaveLength(5)
})

test('01-14에 틀린 문제의 다음 복습일은 01-15다', async () => {
  startScenario('nextday')
  const [first] = (await openTodayStudy()).items
  expect((await submitAnswer({ itemId: first!.itemId, choice: 'DONT_KNOW', elapsedMs: 9_000 })).nextReviewDate).toBe('2027-01-15')
})

test('[D04] 낮은 유형이 없던 사람도 오늘 많이 틀리면 정해진 문장이 바뀐다', async () => {
  startScenario('noweak')
  for (const { itemId } of (await openTodayStudy()).items) await submitAnswer({ itemId, choice: 'DONT_KNOW', elapsedMs: 9_000 })
  await getAnalysis()
  await getAnalysis()
  // 품사 7/12가 가장 낮다. 7/11인 준동사, 문맥 어휘, 관용 표현은 유형 목록의 순서로 준동사가 먼저다
  expect((await getAnalysis()).points.map(({ type }) => type)).toEqual(['품사', '준동사'])
})
