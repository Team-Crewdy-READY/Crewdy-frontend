import type { WordAnswerRequest, WordCard, WordItem, WordResult, WordTest } from '@/features/learning/types'
import { me } from './account'
import { MockError, type MockHandler } from './handler'
import { paginate } from './paging'
import { words } from './wordList'

/** 가상데이터 4장: L2는 어제 틀린 W03, W06, W08을 먼저 복습하고 새 단어로 채운다. L1은 모두 새 단어다 */
const L1_WORD_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const L2_WORD_IDS = [3, 6, 8, 11, 12, 13, 14, 15, 16, 17]

/** L2가 어제 틀린 단어. 복습 단계는 1일이다 */
const L2_REVIEW_IDS = [3, 6, 8]

/** 새로고침하면 처음으로 돌아간다. */
export const wordResults = new Map<number, WordResult>()

const getTodayWords = () => (me.accountId === 2 ? L2_WORD_IDS : L1_WORD_IDS).map((id) => words.find(({ wordId }) => wordId === id)!)

const itemIdOf = (index: number) => me.accountId * 100 + index + 1

const openToday = (): WordTest => ({
  date: me.today,
  items: getTodayWords().map(({ word, choices }, index): WordItem => ({ itemId: itemIdOf(index), word, choices, result: wordResults.get(itemIdOf(index)) ?? null })),
})

const DAY_MS = 86_400_000
/** 푼 날부터 센다. 새 단어를 맞히면 7일 뒤, 1일 단계의 복습을 맞히면 3일 뒤, 틀리면 다음 날이다 (기획안 5-5, 5-6) */
function nextReviewDate(wordId: number, correct: boolean) {
  const isReview = me.accountId === 2 && L2_REVIEW_IDS.includes(wordId)
  const days = !correct ? 1 : isReview ? 3 : 7
  return new Date(Date.parse(me.today) + days * DAY_MS).toISOString().slice(0, 10)
}

function answer(itemId: number, body: unknown): WordResult {
  // 값 → 있는지 → 지금 상태의 순서로 본다 (API명세서 1-6). 어휘에는 "모르겠어요"가 없다
  const { choice } = (body ?? {}) as Partial<WordAnswerRequest>
  if (!choice || !['A', 'B', 'C', 'D'].includes(choice)) {
    throw new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', [{ name: 'choice', message: '보기를 골라 주세요.' }])
  }
  const word = getTodayWords()[itemId - itemIdOf(0)]
  if (!word) throw new MockError(404, 'NOT_FOUND', '찾을 수 없어요.')

  const saved = wordResults.get(itemId)
  if (saved) {
    if (saved.choice === choice) return saved
    throw new MockError(409, 'ALREADY_ANSWERED', '이미 답을 낸 문제예요.')
  }

  const { wordId, answer: correctChoice, meaning, example, exampleMeaning } = word
  const correct = choice === correctChoice
  const result = { choice, correct, answer: correctChoice, wordId, meaning, example, exampleMeaning, nextReviewDate: nextReviewDate(wordId, correct) }
  wordResults.set(itemId, result)
  return result
}

const toCard = ({ wordId, word, meaning, example, exampleMeaning }: WordCard): WordCard => ({ wordId, word, meaning, example, exampleMeaning })

export const wordHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/words', handle: ({ query }) => paginate(words.map(toCard), query) },
  { method: 'POST', path: '/api/words/today', handle: openToday },
  { method: 'POST', path: '/api/words/items/:itemId/answer', handle: ({ params, body }) => answer(Number(params.itemId), body) },
]
