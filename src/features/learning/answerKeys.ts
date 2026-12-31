/** 답을 내기 전 응답에 있으면 안 되는 칸 (개발규칙 1-1, docs의 API예시 1장). 문제와 단어의 것을 함께 본다 */
const ANSWER_KEYS = [
  'answer', 'type', 'explanation', 'translation', 'choiceReasons', 'cause', 'correct', 'choice',
  'meaning', 'example', 'exampleMeaning',
]

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null
const isSolved = (item: object) => 'result' in item && isObject(item.result) && 'choice' in item.result && Boolean(item.result.choice)

/**
 * 응답에서 아직 풀지 않은 문제와 단어를 모두 찾아, 그 안에 든 정답의 칸을 경로로 준다. 없으면 [].
 * 보기(choices)가 있고 result에 고른 답(choice)이 없으면 풀지 않은 것이다. 복습할 문제는 전에 푼 결과도 있으면 안 되므로 result를 보지 않는다.
 * 오늘의 학습, 오답 복습, 미리 풀기, 어휘가 함께 쓴다.
 */
export function findAnswerKeys(body: unknown, path = '', unsolved = false): string[] {
  if (!isObject(body)) return []
  const inside = unsolved || ('choices' in body && ('reviewId' in body || !isSolved(body)))
  return Object.entries(body).flatMap(([key, value]) => {
    const here = `${path}/${key}`
    return [...(inside && ANSWER_KEYS.includes(key) ? [here] : []), ...findAnswerKeys(value, here, inside)]
  })
}
