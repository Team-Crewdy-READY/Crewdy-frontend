import type { Analysis, AnalysisPoint } from '@/features/ai/types'
import type { Lesson, TypeProgress } from '@/features/learning/types'
import { dayFromToday, me } from './account'
import type { MockHandler } from './handler'
import { byLowest, getTypes } from './progress'
import { results, todaySet } from './study'

/** scenarios.ts가 상태마다 바꾼다. pendingLeft는 오늘 분석을 물었을 때 PENDING으로 답할 남은 횟수다. */
export const analysisMock = { kind: 'AI' as 'AI' | 'RULE', pendingLeft: 2, lessons: [] as Lesson[] }
/** 날짜마다 한 번 준 분석의 종류. 그 뒤에 동의를 바꿔도 받은 글은 바뀌지 않는다 (D-095) */
const given = new Map<string, 'AI' | 'RULE'>()
export function resetAnalysis() {
  given.clear()
  Object.assign(analysisMock, { kind: 'AI', pendingLeft: 2, lessons: [] })
}

/** 직접 지어낸 가짜 자료다 (D-010). 협력 학원의 자료를 받기 전이라 평소에는 없다. */
export const SAMPLE_LESSON: Lesson = {
  lessonId: 7,
  part: 5,
  type: '전치사',
  title: '시간 전치사',
  body: '요일과 날짜 앞에는 on, 월과 연도 앞에는 in, 시각 앞에는 at을 쓴다.',
}

/** 미리 써 둔 예시 문장. 원본은 가상데이터 6-5다. */
const AI_TEXTS = {
  전치사: { finding: '맞아 보이는 보기를 먼저 골랐을 수 있어요.', action: '답을 고르기 전에 나머지 보기가 왜 틀렸는지 말해 보세요.' },
  접속사: { finding: '틀린 이유가 아직 뚜렷하지 않아요.', action: '빈칸 뒤에 주어와 동사가 이어지는지 먼저 확인해 보세요.' },
}

/** 받침에 맞는 조사를 붙인다 */
const withJosa = (word: string, [after, otherwise]: [string, string]) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? after : otherwise)
const countText = ({ solved, correct }: { solved: number; correct: number }) => `${solved}문제 중 ${correct}개를 맞혔어요.`

/** D04의 정해진 문장 표. 위에서부터 맞는 경우 하나를 쓴다. */
function getRuleText(types: TypeProgress[]) {
  const low = types.toSorted(byLowest)
  const weak = low.filter((type) => type.weak)
  const picked = weak.length ? weak : low.filter((type) => type.checkMore).slice(0, 2)
  const texts = picked.map((type) => ({ type: type.type, finding: countText(type), action: '틀린 문제의 해설부터 다시 읽어 보세요.' }))
  const [first, second] = picked
  if (!first) return { summary: '5문제 이상 푼 유형 가운데 정답률이 낮은 유형은 없어요. 여러 유형을 고르게 풀어 보세요.', texts }
  if (weak.length) return { summary: `${first.type} ${countText(first)} 이 유형부터 살펴보세요.`, texts }
  const names = second ? `${withJosa(first.type, ['과', '와'])} ${second.type}` : first.type
  return { summary: `${withJosa(names, ['은', '는'])} 더 확인해 볼 유형이에요.`, texts }
}

/** 미리 써 둔 예시 문장. 01-12의 접속사는 아직 9문제라 할 일에 없다. */
function getSampleText(date: string) {
  if (date === '2027-01-12') return { summary: '전치사에서 함정 보기를 고르는 경우가 많아 보여요.', texts: [{ type: '전치사', ...AI_TEXTS.전치사 }] }
  return {
    summary: '전치사와 접속사를 먼저 살펴보면 좋아요. 전치사는 함정 보기를 고르는 경우가 많아 보여요.',
    texts: [{ type: '전치사', ...AI_TEXTS.전치사 }, { type: '접속사', ...AI_TEXTS.접속사 }],
  }
}

function getAnalysis(): Analysis {
  // L1은 5문제 이상 푼 유형이 없다
  if (me.accountId === 1) return { status: 'NONE', date: null, summary: null, points: [] }

  const finished = results.size > 0 && results.size === todaySet.questionIds.length
  if (finished && me.aiConsent && analysisMock.pendingLeft > 0) {
    analysisMock.pendingLeft -= 1
    return { status: 'PENDING', date: me.today, summary: null, points: [] }
  }

  const date = finished ? me.today : dayFromToday(-1)
  // 다 풀기 전에는 지난 세트의 분석이라 오늘의 답을 넣지 않는다. 지난 세트의 틀린 답은 본문이 없어 번호를 주지 않는다 (가상데이터 6-5)
  const answers = finished ? [...results.values()] : []
  // 동의를 끄면 다음 세트부터 기본 분석이다
  const kind = given.get(date) ?? (finished && !me.aiConsent ? 'RULE' : analysisMock.kind)
  given.set(date, kind)
  const byRule = kind === 'RULE'
  const { summary, texts } = byRule ? getRuleText(getTypes(answers)) : getSampleText(date)
  return {
    status: byRule ? 'FALLBACK' : 'READY',
    date,
    summary,
    points: texts.map((text): AnalysisPoint => {
      const lesson = analysisMock.lessons.find(({ type }) => type === text.type)
      return {
        part: 5,
        ...text,
        lesson: lesson ? { lessonId: lesson.lessonId, title: lesson.title } : null,
        wrongAnswerIds: answers.flatMap(({ type, correct, answerId }) => (type !== text.type || correct || answerId === null ? [] : [answerId])),
      }
    }),
  }
}

export const analysisHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/me/analysis', handle: getAnalysis },
  { method: 'GET', path: '/api/lessons/today', handle: () => ({ items: analysisMock.lessons }) },
]
