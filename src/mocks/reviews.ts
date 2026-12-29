import type { AnswerResult, ReviewAnswerRequest, ReviewItem, TodayReviews } from '@/features/learning/types'
import { me } from './account'
import { MockError, type MockHandler } from './handler'
import { questions } from './questions'
import { checkChoice, grade } from './study'

interface MockReview {
  /** 첫 풀이의 문제 ID. reviewId를 만들 때 쓴다 */
  questionId: number
  /** 본문이 없는 문제라 문장과 보기는 이 문제에서 빌린다 (가상데이터 6-3) */
  bodyOf: number
  round: number
  nextReviewDate: string
  /** 오늘(01-13) 맞혔을 때의 다음 복습일. 1일 단계는 3일 뒤, 3일 단계는 7일 뒤다 (기획안 5-5) */
  dateIfCorrect: string
}

/** 가상데이터 6-3: L2의 오늘 복습 다섯 개. L1은 틀린 문제의 복습일이 내일이라 없다 */
const L2_REVIEWS: MockReview[] = [
  { questionId: 130, bodyOf: 5, round: 1, nextReviewDate: '2027-01-09', dateIfCorrect: '2027-01-16' },
  { questionId: 131, bodyOf: 7, round: 1, nextReviewDate: '2027-01-09', dateIfCorrect: '2027-01-16' },
  { questionId: 135, bodyOf: 8, round: 1, nextReviewDate: '2027-01-09', dateIfCorrect: '2027-01-16' },
  { questionId: 139, bodyOf: 9, round: 1, nextReviewDate: '2027-01-09', dateIfCorrect: '2027-01-16' },
  { questionId: 103, bodyOf: 3, round: 2, nextReviewDate: '2027-01-11', dateIfCorrect: '2027-01-20' },
]
const L2_REST_COUNT = 14
const DATE_IF_WRONG = '2027-01-14'

/** 새로고침하면 처음으로 돌아간다. */
export const reviewResults = new Map<number, AnswerResult>()

const isL2 = () => me.accountId === 2

const reviewIdOf = (questionId: number) => me.accountId * 10_000 + questionId
const bodyOfReview = ({ bodyOf }: MockReview) => questions.find((question) => question.questionId === bodyOf)!

/** 답을 낸 복습은 빠지고 restCount는 그대로다 (API명세서 4-1) */
function getToday(): TodayReviews {
  const items = (isL2() ? L2_REVIEWS : [])
    .filter(({ questionId }) => !reviewResults.has(reviewIdOf(questionId)))
    .map((review): ReviewItem => {
      const { sentence, choices } = bodyOfReview(review)
      const { questionId, round, nextReviewDate } = review
      return { reviewId: reviewIdOf(questionId), round, part: 5, group: null, sentence, choices, nextReviewDate }
    })
  return { items, restCount: isL2() ? L2_REST_COUNT : 0 }
}

function answer(reviewId: number, body: Omit<ReviewAnswerRequest, 'reviewId'> | undefined): AnswerResult {
  // 값 → 있는지 → 지금 상태의 순서로 본다 (API명세서 1-6)
  const choice = checkChoice(body?.choice)
  const review = isL2() ? L2_REVIEWS.find(({ questionId }) => reviewIdOf(questionId) === reviewId) : undefined
  if (!review) throw new MockError(404, 'NOT_FOUND', '찾을 수 없어요.')
  if (body?.round !== review.round) throw new MockError(409, 'REVIEW_ROUND_MISMATCH', '복습 목록이 바뀌었어요.')

  const saved = reviewResults.get(reviewId)
  if (saved) {
    if (saved.choice === choice) return saved
    throw new MockError(409, 'ALREADY_ANSWERED', '이미 답을 낸 문제예요.')
  }

  const graded = grade(bodyOfReview(review), choice, body.elapsedMs)
  const result: AnswerResult = {
    ...graded,
    answerId: me.accountId * 100_000 + review.questionId,
    cause: null,
    nextReviewDate: graded.correct ? review.dateIfCorrect : DATE_IF_WRONG,
  }
  reviewResults.set(reviewId, result)
  return result
}

export const reviewHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/reviews/today', handle: getToday },
  {
    method: 'POST',
    path: '/api/reviews/:reviewId/answer',
    handle: ({ params, body }) => answer(Number(params.reviewId), body as Omit<ReviewAnswerRequest, 'reviewId'> | undefined),
  },
]
