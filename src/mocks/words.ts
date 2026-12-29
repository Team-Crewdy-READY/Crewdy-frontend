import type { WordItem, WordTest } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'
import { words } from './wordList'

/** 가상데이터 4장: L2는 어제 틀린 W03, W06, W08을 먼저 복습하고 새 단어로 채운다. L1은 모두 새 단어다 */
const L1_WORD_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const L2_WORD_IDS = [3, 6, 8, 11, 12, 13, 14, 15, 16, 17]

const getTodayWords = () => (me.accountId === 2 ? L2_WORD_IDS : L1_WORD_IDS).map((id) => words.find(({ wordId }) => wordId === id)!)

const itemIdOf = (index: number) => me.accountId * 100 + index + 1

const openToday = (): WordTest => ({
  date: me.today,
  items: getTodayWords().map(({ word, choices }, index): WordItem => ({ itemId: itemIdOf(index), word, choices, result: null })),
})

export const wordHandlers: MockHandler[] = [{ method: 'POST', path: '/api/words/today', handle: openToday }]
