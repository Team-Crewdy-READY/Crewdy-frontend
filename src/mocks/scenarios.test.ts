import { expect, test } from 'vitest'
import { openTodayStudy, submitAnswer } from '@/features/learning/api'
import { me } from './account'
import { startScenario } from './scenarios'
import { installMockServer } from './server'

const summary = async (state: string | null) => {
  startScenario(state)
  const { items, typeReasons, requestedCount } = await openTodayStudy()
  const solved = items.filter((item) => item.result)
  return {
    made: typeReasons.reduce((sum, { picked }) => sum + picked, 0),
    requestedCount,
    solved: solved.length,
    correct: solved.filter((item) => item.result?.correct).length,
    low: typeReasons.filter(({ reason }) => reason === 'LOW_ACCURACY').map(({ type, picked }) => `${type} ${picked}`),
  }
}

test('[가상데이터 4·6장] 시작 상태마다 문서의 수와 같고, 앞의 상태가 남지 않는다', async () => {
  installMockServer(0)
  const full = { made: 20, requestedCount: 20, solved: 0, correct: 0 }
  const low = ['전치사 3', '접속사 3']
  expect(await summary('done')).toEqual({ ...full, solved: 20, correct: 13, low: [] })
  expect(await summary('solving')).toEqual({ ...full, solved: 12, correct: 12, low })
  expect(await summary('l2')).toEqual({ ...full, low })
  expect(await summary('noweak')).toEqual({ ...full, low: [] })
  expect(await summary('short')).toMatchObject({ made: 15, requestedCount: 20 })
  expect(await summary('empty')).toMatchObject({ made: 0, requestedCount: 20 })
  expect(await summary(null)).toEqual({ ...full, low: [] })
  expect(me).toMatchObject({ name: '김토익', goal: null })
})

test('[가상데이터 6-1] done의 틀린 원인이 문서와 같다', async () => {
  installMockServer(0)
  startScenario('done')
  const { items } = await openTodayStudy()
  // 푸는 순서: Q016, Q022, Q014, Q011, Q002, Q009, Q003
  expect(items.filter((item) => item.result?.correct === false).map((item) => item.result?.cause)).toEqual(['TRAP', 'VOCA', 'TRAP', 'UNKNOWN', 'RUSHED', null, 'TRAP'])
})

test('[기획안 5-5] 전부터 약한 유형이고 표시 없는 보기를 천천히 틀리면 개념 부족이다', async () => {
  installMockServer(0)
  startScenario('l2')
  // L2의 두 번째 문제는 전치사 Q014이고, C에는 표시가 없다
  expect(await submitAnswer({ itemId: 2002, choice: 'C', elapsedMs: 25_000 })).toMatchObject({ type: '전치사', cause: 'CONCEPT' })
})
