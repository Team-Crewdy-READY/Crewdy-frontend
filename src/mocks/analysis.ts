import type { Analysis, AnalysisPoint } from '@/features/ai/types'
import type { Lesson } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'
import { results, todaySet } from './study'

/** scenarios.ts가 상태마다 바꾼다. pendingLeft는 오늘 분석을 물었을 때 PENDING으로 답할 남은 횟수다. */
export const analysisMock = { kind: 'AI' as 'AI' | 'RULE' | 'NO_LOW_TYPE', pendingLeft: 2, lessons: [] as Lesson[] }
export const resetAnalysis = () => Object.assign(analysisMock, { kind: 'AI', pendingLeft: 2, lessons: [] })

/** 직접 지어낸 가짜 자료다 (D-010). 협력 학원의 자료를 받기 전이라 평소에는 없다. */
export const SAMPLE_LESSON: Lesson = {
  lessonId: 7,
  part: 5,
  type: '전치사',
  title: '시간 전치사',
  body: '요일과 날짜 앞에는 on, 월과 연도 앞에는 in, 시각 앞에는 at을 쓴다.',
}

/** 미리 써 둔 예시 문장. 원본은 가상데이터 6-5다. */
const AI_POINTS = {
  전치사: { finding: '맞아 보이는 보기를 먼저 골랐을 수 있어요.', action: '답을 고르기 전에 나머지 보기가 왜 틀렸는지 말해 보세요.' },
  접속사: { finding: '틀린 이유가 아직 뚜렷하지 않아요.', action: '빈칸 뒤에 주어와 동사가 이어지는지 먼저 확인해 보세요.' },
}

const answersOf = (type: string) => [...results.values()].filter((result) => result.type === type)

/** 정해진 문장의 숫자. 오늘의 답까지 더한다. */
function countOf(type: string) {
  const [solved, correct] = todaySet.stats[type] ?? [0, 0]
  const answers = answersOf(type)
  return `${solved + answers.length}문제 중 ${correct + answers.filter((result) => result.correct).length}개를 맞혔어요.`
}

function pointOf(type: string, text: Pick<AnalysisPoint, 'finding' | 'action'>): AnalysisPoint {
  const lesson = analysisMock.lessons.find((item) => item.type === type)
  return {
    part: 5,
    type,
    ...text,
    lesson: lesson ? { lessonId: lesson.lessonId, title: lesson.title } : null,
    wrongAnswerIds: answersOf(type).flatMap(({ correct, answerId }) => (correct || answerId === null ? [] : [answerId])),
  }
}

function getAnalysis(): Analysis {
  // L1은 5문제 이상 푼 유형이 없다
  if (me.accountId === 1) return { status: 'NONE', date: null, summary: null, points: [] }

  const finished = results.size > 0 && results.size === todaySet.questionIds.length
  if (finished && analysisMock.pendingLeft > 0) {
    analysisMock.pendingLeft -= 1
    return { status: 'PENDING', date: me.today, summary: null, points: [] }
  }

  const date = finished ? me.today : '2027-01-12'
  // shortcut: 오늘 많이 틀려 70%보다 낮아져도 문장이 같다. L3를 더할 때 D04의 표대로 고른다
  if (analysisMock.kind === 'NO_LOW_TYPE') {
    return { status: 'FALLBACK', date, summary: '5문제 이상 푼 유형 가운데 정답률이 낮은 유형은 없어요. 여러 유형을 고르게 풀어 보세요.', points: [] }
  }
  // shortcut: 정해진 문장은 다 푼 L2의 두 유형만 만든다. L3를 더할 때 D04의 표대로 유형을 고른다
  if (analysisMock.kind === 'RULE') {
    const points = ['전치사', '접속사'].map((type) => pointOf(type, { finding: countOf(type), action: '틀린 문제의 해설부터 다시 읽어 보세요.' }))
    return { status: 'FALLBACK', date, summary: `전치사 ${countOf('전치사')} 이 유형부터 살펴보세요.`, points }
  }
  if (!finished) {
    // 01-12의 문제는 본문이 없어 틀린 답의 번호를 주지 않는다. 오늘 푼 답은 이 분석의 것이 아니다
    const points = [{ ...pointOf('전치사', AI_POINTS.전치사), wrongAnswerIds: [] }]
    return { status: 'READY', date, summary: '전치사에서 함정 보기를 고르는 경우가 많아 보여요.', points }
  }
  return {
    status: 'READY',
    date,
    summary: '전치사와 접속사를 먼저 살펴보면 좋아요. 전치사는 함정 보기를 고르는 경우가 많아 보여요.',
    points: [pointOf('전치사', AI_POINTS.전치사), pointOf('접속사', AI_POINTS.접속사)],
  }
}

export const analysisHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/me/analysis', handle: getAnalysis },
  { method: 'GET', path: '/api/lessons/today', handle: () => ({ items: analysisMock.lessons }) },
]
