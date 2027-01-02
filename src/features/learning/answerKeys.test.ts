import { expect, test } from 'vitest'
import { findAnswerKeys } from './answerKeys'

const choices = { A: 'a', B: 'b', C: 'c', D: 'd' }

test('[개발규칙 1-1] 풀지 않은 문제에 든 정답의 칸을 깊은 곳까지 찾는다', () => {
  expect(findAnswerKeys({ items: [{ choices, result: null, answer: 'A' }, { choices, group: { translation: null } }, { choices, meaning: '뜻' }] })).toEqual([
    '/items/0/answer', '/items/1/group/translation', '/items/2/meaning',
  ])
})

test('[개발규칙 1-1] 숨길 칸 11개를 하나도 놓치지 않는다', () => {
  // API예시 1장의 표와 같다. 하나가 목록에서 빠지면 정답이 새도 다른 테스트가 모두 통과한다
  const keys = ['answer', 'type', 'explanation', 'translation', 'choiceReasons', 'cause', 'correct', 'choice', 'meaning', 'example', 'exampleMeaning']
  expect(findAnswerKeys({ choices, result: null, ...Object.fromEntries(keys.map((key) => [key, 'x'])) })).toEqual(keys.map((key) => `/${key}`))
})

test('[API명세서 1-4] 복습할 문제에는 전에 푼 결과도 없어야 한다', () => {
  expect(findAnswerKeys({ items: [{ reviewId: 1, choices, result: { answer: 'A' } }] })).toEqual(['/items/0/result/answer'])
})

test('[개발규칙 1-1] result가 있어도 고른 답이 없으면 풀지 않은 것이다', () => {
  expect(findAnswerKeys({ items: [{ choices, result: { answer: 'A', choice: null } }] })).toEqual(['/items/0/result/answer', '/items/0/result/choice'])
})

test('[개발규칙 1-1] 이미 푼 문제와 추천한 이유의 칸은 잡지 않는다', () => {
  expect(findAnswerKeys({ typeReasons: [{ type: '시제', correct: 3 }], items: [{ choices, result: { choice: 'B', answer: 'A', type: '시제' } }, { choices, result: null }] })).toEqual([])
})
