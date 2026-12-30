import { beforeEach, expect, test } from 'vitest'
import { saveGoal } from '@/features/account/api'
import { getPlan, getProgress, openTodayStudy, submitAnswer } from '@/features/learning/api'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  installMockServer(0)
})

const typeRows = async () =>
  (await getProgress()).types.map(({ type, solved, correct, accuracy, change, weak, checkMore }) => [type, solved, correct, accuracy, change, weak ? '약한 유형' : checkMore ? '더 확인' : ''])
const groupRows = async () => (await getProgress()).typeGroups.map(({ code, solved, correct, accuracy }) => [code, solved, correct, accuracy])

test('[가상데이터 6-2] L2의 현황과 계획이 문서의 값과 같다', async () => {
  startScenario('l2')
  expect(await typeRows()).toEqual([
    ['품사', 9, 7, 78, -2, ''],
    ['문장 구조', 9, 8, 89, 9, ''],
    ['시제', 20, 15, 75, 35, ''],
    ['준동사', 8, 7, 88, 8, ''],
    ['전치사', 12, 5, 42, 2, '약한 유형'],
    ['접속사', 9, 4, 44, -16, '더 확인'],
    ['문맥 어휘', 8, 7, 88, 8, ''],
    ['관용 표현', 8, 7, 88, 8, ''],
  ])
  expect(await groupRows()).toEqual([['TG01', 18, 15, 83], ['TG02', 28, 22, 79], ['TG03', 21, 9, 43], ['TG04', 16, 14, 88]])
  expect(await getProgress()).toMatchObject({
    initialDiagnosis: { solved: 84, required: 20 },
    causes: [{ cause: 'TRAP', count: 10 }, { cause: 'UNKNOWN', count: 6 }, { cause: 'RUSHED', count: 2 }, { cause: 'VOCA', count: 2 }, { cause: 'GRAMMAR', count: 1 }, { cause: 'CONCEPT', count: 1 }],
    solvedThisWeek: 44, correctThisWeek: 33, wrongThisWeek: 10, excludedThisWeek: 1, reviewedThisWeek: 5, wordsThisWeek: 10,
    studySecondsToday: 0, studySecondsThisWeek: 1218,
    studyDates: ['2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12'],
    estimatedScore: { status: 'NOT_READY', total: null },
  })
  expect(await getPlan()).toMatchObject({
    countedThisWeek: 34, targetThisWeek: 140, achievementRate: 24, focusTypes: [{ part: 5, type: '전치사' }],
    lastWeek: { counted: 40, target: 80, achievementRate: 50 },
  })
})

test('[가상데이터 6-1] L1이 세트를 마치면 묶음의 결과가 나오고 세부 유형은 표본 부족이다', async () => {
  startScenario('done')
  expect(await groupRows()).toEqual([['TG01', 5, 3, 60], ['TG02', 5, 3, 60], ['TG03', 5, 3, 60], ['TG04', 5, 4, 80]])
  const progress = await getProgress()
  for (const type of progress.types) {
    expect(type).toMatchObject({ accuracy: null, accuracyReason: 'INSUFFICIENT_SAMPLE', change: null, changeReason: 'NOT_AVAILABLE', weak: false, checkMore: false })
  }
  // 8초인 Q002를 빼고 모두 25초다
  expect(progress).toMatchObject({ solvedThisWeek: 20, correctThisWeek: 13, wrongThisWeek: 7, studySecondsToday: 483, studySecondsThisWeek: 483, studyDates: ['2027-01-13'] })
  expect(await getPlan()).toMatchObject({ countedThisWeek: 20, targetThisWeek: 100, achievementRate: 20, lastWeek: null })
})

test('답을 내면 세트, 현황, 계획의 수가 함께 바뀐다', async () => {
  startScenario('l2')
  // Q021 문맥 어휘를 "모르겠어요"로 낸다
  await submitAnswer({ itemId: 2001, choice: 'DONT_KNOW', elapsedMs: 9_000 })
  expect((await openTodayStudy()).items.filter(({ result }) => result)).toHaveLength(1)
  const progress = await getProgress()
  expect(progress).toMatchObject({ solvedThisWeek: 45, correctThisWeek: 33, wrongThisWeek: 11, studySecondsToday: 9, studySecondsThisWeek: 1227 })
  expect(progress.types.find(({ type }) => type === '문맥 어휘')).toMatchObject({ solved: 9, correct: 7, accuracy: 78, change: -2 })
  expect(progress.causes.reduce((total, { count }) => total + count, 0)).toBe(22)
  expect(await getPlan()).toMatchObject({ countedThisWeek: 35, achievementRate: 25 })
})

test('[기획안 5-7] 앱이 내지 못한 문제는 이번 주 목표에서 뺀다', async () => {
  startScenario('short')
  expect((await getPlan()).targetThisWeek).toBe(135)
  startScenario('empty')
  expect((await getPlan()).targetThisWeek).toBe(120)
})

test('푼 문제가 없으면 모두 0이고 정답률은 없다', async () => {
  startScenario(null)
  const progress = await getProgress()
  expect(progress).toMatchObject({ solvedThisWeek: 0, studySecondsThisWeek: 0, studyDates: [], causes: [], initialDiagnosis: { solved: 0 } })
  expect(progress.types.every(({ solved, accuracy }) => solved === 0 && accuracy === null)).toBe(true)
  expect(await getPlan()).toMatchObject({ countedThisWeek: 0, achievementRate: 0 })
})

test('[기획안 5-7] 오늘 세트를 푼 뒤 하루 문제 수를 바꾸면 내일부터 센다', async () => {
  startScenario('done')
  await saveGoal({ dailyCount: 30 })
  expect((await getPlan()).targetThisWeek).toBe(20 + 30 * 4)
})

test('[기획안 5-10] 약한 유형이 없으면 집중할 유형도 없다', async () => {
  startScenario('noweak')
  expect(await getPlan()).toMatchObject({ focusTypes: [], comment: { message: '이번 주는 여러 유형을 고르게 풀어요.' } })
})
