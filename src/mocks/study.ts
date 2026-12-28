import type { AnswerRequest, AnswerResult, Choice, StudyItem, StudySet, TypeReason } from '@/features/learning/types'
import { me } from './account'
import { MockError, type MockHandler } from './handler'
import { questions, type MockQuestion } from './questions'

/** 가상데이터 4장: L1의 오늘 세트, 푸는 순서 */
const todayQuestionIds = [8, 13, 1, 19, 10, 16, 22, 4, 7, 14, 20, 11, 2, 17, 9, 23, 5, 15, 21, 3]
const NEXT_REVIEW_DATE = '2027-01-14'
const RUSHED_MS = 10_000
const MAX_ELAPSED_MS = 300_000

const todayQuestions = todayQuestionIds.map((id) => questions.find((question) => question.questionId === id)!)

/** 새로고침하면 처음으로 돌아간다. */
const results = new Map<number, AnswerResult>()

const itemIdOf = (index: number) => me.accountId * 1000 + index + 1

function causeOf(question: MockQuestion, choice: Choice, elapsedMs: number | null) {
  if (choice === 'DONT_KNOW' || choice === question.answer) return null
  // L1은 약한 유형이 없어 "개념 부족"은 나오지 않는다 (기획안 5-5)
  return question.marks[choice] ?? (elapsedMs !== null && elapsedMs <= RUSHED_MS ? 'RUSHED' : 'UNKNOWN')
}

function openToday(): StudySet {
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
  const typeReasons = [...new Set(questions.map((question) => question.type))].map(
    (type): TypeReason => ({
      part: 5,
      type,
      solved: 0,
      correct: 0,
      picked: todayQuestions.filter((question) => question.type === type).length,
      reason: 'LESS_SOLVED',
    }),
  )
  return { date: me.today, requestedCount: todayQuestions.length, pickedBy: 'RULE', typeReasons, items }
}

function answer(itemId: number, body: Omit<AnswerRequest, 'itemId'> | undefined): AnswerResult {
  // 값 → 있는지 → 지금 상태의 순서로 본다 (API명세서 1-6)
  const choice = body?.choice
  if (!choice || !['A', 'B', 'C', 'D', 'DONT_KNOW'].includes(choice)) {
    throw new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', [{ name: 'choice', message: '보기를 골라 주세요.' }])
  }
  const question = todayQuestions[itemId - itemIdOf(0)]
  if (!question) throw new MockError(404, 'NOT_FOUND', '찾을 수 없어요.')

  const saved = results.get(itemId)
  if (saved) {
    if (saved.choice === choice) return saved
    throw new MockError(409, 'ALREADY_ANSWERED', '이미 답을 낸 문제예요.')
  }

  const elapsedMs = body.elapsedMs && body.elapsedMs > 0 ? Math.min(body.elapsedMs, MAX_ELAPSED_MS) : null
  const correct = choice === question.answer
  const result: AnswerResult = {
    answerId: me.accountId * 100_000 + question.questionId,
    choice,
    correct,
    answer: question.answer,
    type: question.type,
    cause: causeOf(question, choice, elapsedMs),
    elapsedMs,
    source: 'PARTNER',
    explanation: question.explanation,
    choiceReasons: question.choiceReasons,
    translation: question.translation,
    nextReviewDate: correct ? null : NEXT_REVIEW_DATE,
  }
  results.set(itemId, result)
  return result
}

export const studyHandlers: MockHandler[] = [
  { method: 'POST', path: '/api/study/today', handle: openToday },
  {
    method: 'POST',
    path: '/api/study/items/:itemId/answer',
    handle: ({ params, body }) => answer(Number(params.itemId), body as Omit<AnswerRequest, 'itemId'> | undefined),
  },
]
