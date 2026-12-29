import type { AnswerRequest, AnswerResult, Choice, StudyItem, StudySet, TypeReason } from '@/features/learning/types'
import { dayFromToday, me } from './account'
import { MockError, type MockHandler } from './handler'
import { questions, type MockQuestion } from './questions'

/** 가상데이터 4장: L1의 오늘 세트, 푸는 순서 */
export const L1_QUESTION_IDS = [8, 13, 1, 19, 10, 16, 22, 4, 7, 14, 20, 11, 2, 17, 9, 23, 5, 15, 21, 3]
const RUSHED_MS = 10_000
const MAX_ELAPSED_MS = 300_000

/** 오늘 세트의 재료. scenarios.ts가 상태마다 바꾼다. stats는 유형마다 전에 푼 수와 맞힌 수다. */
export const todaySet = {
  requestedCount: 20,
  questionIds: L1_QUESTION_IDS,
  stats: {} as Record<string, [solved: number, correct: number]>,
  /** 있으면 자정이 지난 것이다. 새 답을 받지 않고 이것을 불러 다음 날로 넘긴다 */
  openNextDay: null as (() => void) | null,
}

const getTodayQuestions = () => todaySet.questionIds.map((id) => questions.find((question) => question.questionId === id)!)

/** 새로고침하면 처음으로 돌아간다. */
export const results = new Map<number, AnswerResult>()

/** 01-14의 세트는 100을 더해 어제의 번호와 겹치지 않게 한다 (가상데이터 6-6) */
const itemIdOf = (index: number) => me.accountId * 1000 + (me.today === '2027-01-13' ? 0 : 100) + index + 1

function causeOf(question: MockQuestion, choice: Choice, elapsedMs: number | null) {
  if (choice === 'DONT_KNOW' || choice === question.answer) return null
  // 보기 표시 → 서두름 → 개념 부족의 순서로 본다 (기획안 5-5)
  if (question.marks[choice]) return question.marks[choice]
  if (elapsedMs !== null && elapsedMs <= RUSHED_MS) return 'RUSHED'
  const [solved, correct] = todaySet.stats[question.type] ?? [0, 0]
  return solved >= 10 && correct / solved < 0.7 ? 'CONCEPT' : 'UNKNOWN'
}

function openToday(): StudySet {
  const todayQuestions = getTodayQuestions()
  const items = todayQuestions.map(
    ({ sentence, choices }, index): StudyItem => ({
      itemId: itemIdOf(index),
      part: 5,
      group: null,
      sentence,
      choices,
      excluded: false,
      result: results.get(itemIdOf(index)) ?? null,
    }),
  )
  const typeReasons = [...new Set(todayQuestions.map((question) => question.type))].map((type): TypeReason => {
    const [solved, correct] = todaySet.stats[type] ?? [0, 0]
    return {
      part: 5,
      type,
      solved,
      correct,
      picked: todayQuestions.filter((question) => question.type === type).length,
      // 5문제 이상 풀었고 70%보다 낮다 (기획안 5-3)
      reason: solved >= 5 && correct / solved < 0.7 ? 'LOW_ACCURACY' : 'LESS_SOLVED',
    }
  })
  return { date: me.today, requestedCount: todaySet.requestedCount, pickedBy: 'RULE', typeReasons, items }
}

/** 고른 답의 값을 본다. 오늘의 학습과 복습이 함께 쓴다 */
export function checkChoice(choice: Choice | undefined) {
  if (!choice || !['A', 'B', 'C', 'D', 'DONT_KNOW'].includes(choice)) {
    throw new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', [{ name: 'choice', message: '보기를 골라 주세요.' }])
  }
  return choice
}

/** 틀린 원인과 다음 복습일은 부르는 쪽이 정한다 */
export const grade = (question: MockQuestion, choice: Choice, elapsedMs: number | null) => ({
  choice,
  correct: choice === question.answer,
  answer: question.answer,
  type: question.type,
  elapsedMs: elapsedMs && elapsedMs > 0 ? Math.min(elapsedMs, MAX_ELAPSED_MS) : null,
  source: 'PARTNER' as const,
  explanation: question.explanation,
  choiceReasons: question.choiceReasons,
  translation: question.translation,
})

function answer(itemId: number, body: Omit<AnswerRequest, 'itemId'> | undefined): AnswerResult {
  // 값 → 있는지 → 지금 상태의 순서로 본다 (API명세서 1-6)
  const choice = checkChoice(body?.choice)
  const question = getTodayQuestions()[itemId - itemIdOf(0)]
  if (!question) throw new MockError(404, 'NOT_FOUND', '찾을 수 없어요.')

  const saved = results.get(itemId)
  if (saved) {
    if (saved.choice === choice) return saved
    throw new MockError(409, 'ALREADY_ANSWERED', '이미 답을 낸 문제예요.')
  }

  if (todaySet.openNextDay) {
    todaySet.openNextDay()
    throw new MockError(409, 'SET_CLOSED', '날짜가 바뀌었어요. 오늘의 학습을 새로 열어 주세요.')
  }

  const graded = grade(question, choice, body?.elapsedMs ?? null)
  const result: AnswerResult = {
    ...graded,
    answerId: me.accountId * 100_000 + question.questionId,
    cause: causeOf(question, choice, graded.elapsedMs),
    nextReviewDate: graded.correct ? null : dayFromToday(1),
  }
  results.set(itemId, result)
  return result
}

/** 앞의 count문제를 푼 상태로 만든다. wrong에 없는 문제는 맞힌다. 시간을 안 적으면 25초다. */
export function solve(count: number, wrong: Record<number, [choice: Choice, elapsedMs?: number]> = {}) {
  getTodayQuestions()
    .slice(0, count)
    .forEach(({ questionId, answer: correct }, index) => {
      const [choice, elapsedMs = 25_000] = wrong[questionId] ?? [correct]
      answer(itemIdOf(index), { choice, elapsedMs })
    })
}

export const studyHandlers: MockHandler[] = [
  { method: 'POST', path: '/api/study/today', handle: openToday },
  {
    method: 'POST',
    path: '/api/study/items/:itemId/answer',
    handle: ({ params, body }) => answer(Number(params.itemId), body as Omit<AnswerRequest, 'itemId'> | undefined),
  },
]
