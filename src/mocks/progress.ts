import type { Cause, Progress, TypeGroup, TypeProgress } from '@/features/learning/types'
import { me } from './account'
import type { MockHandler } from './handler'
import { getHistory } from './history'
import { questions } from './questions'
import { reviewResults } from './reviews'
import { results, todaySet } from './study'
import { wordResults } from './words'

const MIN_SOLVED = 5
const WEAK_MIN_SOLVED = 10
const REQUIRED_FIRST_ANSWERS = 20
/** shortcut: 단어의 푼 시간을 따로 저장하지 않아 가상데이터 1장의 6초로 센다. M1은 서버가 저장한 시간을 쓴다 */
const SECONDS_PER_WORD = 6
/** 유형 목록의 순서 (기획안 5-3) */
const TYPES = [...new Set(questions.map(({ type }) => type))]
const GROUPS = [
  { code: 'TG01', name: '품사·문장 구조', types: ['품사', '문장 구조'] },
  { code: 'TG02', name: '동사·준동사', types: ['시제', '준동사'] },
  { code: 'TG03', name: '전치사·접속사', types: ['전치사', '접속사'] },
  { code: 'TG04', name: '어휘·표현', types: ['문맥 어휘', '관용 표현'] },
]
const CAUSES: Cause[] = ['TRAP', 'UNKNOWN', 'RUSHED', 'VOCA', 'GRAMMAR', 'CONCEPT']

type Count = Pick<TypeProgress, 'solved' | 'correct'>

const accuracyOf = (solved: number, correct: number) => (solved < MIN_SOLVED ? null : Math.round((correct / solved) * 100))
/** 정답률이 낮은 것부터, 같으면 많이 푼 것부터. 정렬이 같은 값의 순서를 지키므로 마지막은 유형 목록의 순서다 */
export const byLowest = (a: Count, b: Count) => a.correct / a.solved - b.correct / b.solved || b.solved - a.solved
const isLow = ({ solved, correct }: Count) => correct * 100 < 70 * solved
const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0)

/** 오늘 전의 값이 필요하면 빈 배열을 넣는다 */
export function getTypes(today = [...results.values()]): TypeProgress[] {
  const { lastWeekStats } = getHistory()
  const counts = TYPES.map((type) => {
    // shortcut: 최근 20개로 자르지 않는다. 20개를 넘는 유형은 L2의 시제뿐이고 오늘 세트에 없다. 자유 학습을 더할 때 자른다
    const [solved, correct] = todaySet.stats[type] ?? [0, 0]
    const answers = today.filter((result) => result.type === type)
    return { type, solved: solved + answers.length, correct: correct + answers.filter((result) => result.correct).length }
  })
  const weakTypes = counts
    .filter((count) => count.solved >= WEAK_MIN_SOLVED && isLow(count))
    .sort(byLowest)
    .slice(0, 2)
    .map(({ type }) => type)

  return counts.map(({ type, solved, correct }) => {
    const accuracy = accuracyOf(solved, correct)
    const before = accuracyOf(...(lastWeekStats[type] ?? [0, 0]))
    const change = accuracy === null || before === null ? null : accuracy - before
    return {
      part: 5,
      type,
      solved,
      correct,
      accuracy,
      accuracyReason: accuracy === null ? 'INSUFFICIENT_SAMPLE' : null,
      change,
      changeReason: change === null ? 'NOT_AVAILABLE' : null,
      weak: weakTypes.includes(type),
      checkMore: solved >= MIN_SOLVED && solved < WEAK_MIN_SOLVED && isLow({ solved, correct }),
    }
  })
}

function getProgress(): Progress {
  const { firstAnswers, level, causes, week, studyDates } = getHistory()
  const today = [...results.values()]
  const correctToday = today.filter(({ correct }) => correct).length
  const secondsToday = Math.round(sum([...today, ...reviewResults.values()].map(({ elapsedMs }) => elapsedMs ?? 0)) / 1000) + wordResults.size * SECONDS_PER_WORD
  const types = getTypes()
  return {
    types,
    minSolved: MIN_SOLVED,
    initialDiagnosis: { solved: firstAnswers + today.length, required: REQUIRED_FIRST_ANSWERS },
    typeGroups: GROUPS.map(({ code, name, types: members }): TypeGroup => {
      const inGroup = types.filter(({ type }) => members.includes(type))
      const solved = sum(inGroup.map((type) => type.solved))
      const correct = sum(inGroup.map((type) => type.correct))
      const accuracy = accuracyOf(solved, correct)
      return { code, name, solved, correct, accuracy, accuracyReason: accuracy === null ? 'INSUFFICIENT_SAMPLE' : null }
    }),
    // shortcut: 오늘의 답으로 수준을 다시 정하지 않는다. M0 화면에 수준이 없다. 보이게 되면 기획안 5-9대로 센다
    levels: [{ part: 5, level }],
    causes: CAUSES.map((cause) => ({ cause, count: (causes[cause] ?? 0) + today.filter((result) => result.cause === cause).length }))
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count),
    solvedThisWeek: week.solved + today.length,
    correctThisWeek: week.correct + correctToday,
    wrongThisWeek: week.wrong + today.length - correctToday,
    excludedThisWeek: week.excluded,
    reviewedThisWeek: week.reviewed + reviewResults.size,
    wordsThisWeek: week.words + wordResults.size,
    studySecondsToday: secondsToday,
    studySecondsThisWeek: week.seconds + secondsToday,
    studyDates: today.length || reviewResults.size || wordResults.size ? [...studyDates, me.today] : studyDates,
    estimatedScore: { status: 'NOT_READY', missing: ['LC', 'PART6', 'PART7'], lc: null, rc: null, total: null },
  }
}

export const progressHandlers: MockHandler[] = [{ method: 'GET', path: '/api/me/progress', handle: getProgress }]
