import { beforeEach, expect, test } from 'vitest'
import { getMe, saveGoal } from '@/features/account/api'
import { getPlan } from '@/features/learning/api'
import { me } from './account'
import { installMockServer } from './server'

const realFetch = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = realFetch
  me.goal = null
  history.replaceState(null, '', '/')
  installMockServer(0)
})

test('[API명세서 2장] 바꾼 칸만 바뀌고 null이면 비운다. {}를 보내면 goal이 null이 아니게 된다', async () => {
  expect((await saveGoal({})).goal).toEqual({ targetScore: null, examDate: null, dailyCount: null })
  await saveGoal({ targetScore: 700, dailyCount: 10 })
  await saveGoal({ examDate: '2027-01-13', dailyCount: null })
  expect((await getMe()).goal).toEqual({ targetScore: 700, examDate: '2027-01-13', dailyCount: null })
})

test.each([
  ['targetScore', { targetScore: 5 }],
  ['targetScore', { targetScore: 995 }],
  ['targetScore', { targetScore: 702 }],
  ['examDate', { examDate: '2027-01-12' }],
])('[인수 조건 3, 4] 틀린 %s %o 는 400이고 전에 저장한 값이 그대로다', async (name, changes) => {
  await saveGoal({ targetScore: 700 })
  await expect(saveGoal(changes)).rejects.toMatchObject({ status: 400, code: 'INVALID_INPUT', fields: [{ name }] })
  expect(me.goal).toEqual({ targetScore: 700, examDate: null, dailyCount: null })
})

test('[기획안 5-1] 첫날은 최소 20문제로 이번 주 목표를 센다', async () => {
  const targets = []
  for (const dailyCount of [null, 10, 20, 30] as const) {
    await saveGoal({ dailyCount })
    targets.push((await getPlan()).targetThisWeek)
  }
  expect(targets).toEqual([100, 60, 100, 150])
})

test('?mock=error&api=주소 는 그 API만 실패한다', async () => {
  history.replaceState(null, '', '/?mock=error&api=/api/me/plan')
  await expect(getPlan()).rejects.toMatchObject({ status: 500 })
  expect((await getMe()).name).toBe('김토익')
})
