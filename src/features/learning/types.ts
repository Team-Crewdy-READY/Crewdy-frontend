export type ChoiceKey = 'A' | 'B' | 'C' | 'D'
/** "모르겠어요"는 DONT_KNOW (D-047) */
export type Choice = ChoiceKey | 'DONT_KNOW'
export type Cause = 'TRAP' | 'VOCA' | 'GRAMMAR' | 'RUSHED' | 'CONCEPT' | 'UNKNOWN'

/** 답을 낸 뒤에만 온다 (API명세서 3-2) */
export interface AnswerResult {
  /** 첫 풀이의 번호. 복습에서 첫 풀이가 없으면 null이다 (API명세서 4-2) */
  answerId: number | null
  choice: Choice
  correct: boolean
  answer: ChoiceKey
  type: string
  cause: Cause | null
  elapsedMs: number | null
  source: 'PARTNER' | 'AI'
  explanation: string
  choiceReasons: Partial<Record<ChoiceKey, string>>
  translation: string | null
  nextReviewDate: string | null
}

/** result가 null이면 정답, 해설, 해석, 유형이 어디에도 없다 (개발규칙 1-1) */
export interface StudyItem {
  itemId: number
  part: number
  group: null
  sentence: string
  choices: Partial<Record<ChoiceKey, string>>
  excluded: boolean
  result: AnswerResult | null
}

export interface TypeReason {
  part: number
  type: string
  solved: number
  correct: number
  picked: number
  reason: 'LOW_ACCURACY' | 'LESS_SOLVED'
}

/** POST /api/study/today (API명세서 3-1) */
export interface StudySet {
  date: string
  requestedCount: number
  pickedBy: 'RULE' | 'FREE' | 'DIAGNOSIS' | 'AI'
  typeReasons: TypeReason[]
  items: StudyItem[]
}

/** accuracy와 change는 null일 때만 이유가 있다 (API명세서 1-4, 5장) */
export interface TypeProgress {
  part: number
  type: string
  solved: number
  correct: number
  accuracy: number | null
  accuracyReason: 'INSUFFICIENT_SAMPLE' | null
  /** 지난주가 끝났을 때와의 차이(%p) */
  change: number | null
  changeReason: 'NOT_AVAILABLE' | null
  /** 약한 유형 (10문제부터) */
  weak: boolean
  /** 더 확인해 볼 유형 (5~9문제) */
  checkMore: boolean
}

export interface TypeGroup {
  code: string
  name: string
  solved: number
  correct: number
  accuracy: number | null
  accuracyReason: 'INSUFFICIENT_SAMPLE' | null
}

/** GET /api/me/progress (API명세서 5장) */
export interface Progress {
  types: TypeProgress[]
  /** 정답률을 보이는 데 필요한 푼 수 */
  minSolved: number
  initialDiagnosis: { solved: number; required: number }
  typeGroups: TypeGroup[]
  levels: { part: number; level: number }[]
  causes: { cause: Cause; count: number }[]
  /** 맞힘 + 틀림 + 채점 제외 */
  solvedThisWeek: number
  correctThisWeek: number
  wrongThisWeek: number
  excludedThisWeek: number
  reviewedThisWeek: number
  wordsThisWeek: number
  studySecondsToday: number
  studySecondsThisWeek: number
  studyDates: string[]
  /** M1까지 항상 NOT_READY다 (기획안 5-12) */
  estimatedScore: { status: 'NOT_READY'; missing: string[]; lc: null; rc: null; total: null }
}

/** GET /api/me/plan (API명세서 6장) */
export interface Plan {
  weekStart: string
  dailyCount: number
  chosenByLearner: boolean
  decidedBy: 'RULE' | 'AI'
  /** 약한 유형 최대 2개. 비어 있으면 "여러 유형 고르게" */
  focusTypes: { part: number; type: string }[]
  wordCount: number
  /** 목표 인정량. 자유 학습과 짧은 진단은 넣지 않는다 */
  countedThisWeek: number
  targetThisWeek: number
  /** 목표가 0이면 null (미산정) */
  achievementRate: number | null
  lastWeek: { counted: number; target: number; achievementRate: number | null } | null
  comment: { status: string; message: string; tips: string[] }
}

/** GET /api/lessons/today의 items (API명세서 6장) */
export interface Lesson {
  lessonId: number
  part: number
  type: string
  title: string
  body: string
}

export interface AnswerRequest {
  itemId: number
  choice: Choice
  elapsedMs: number | null
}

/** 정답, 해설, 해석, 유형, 전에 고른 답이 없다 (API명세서 4-1) */
export interface ReviewItem {
  reviewId: number
  round: number
  part: number
  group: null
  sentence: string
  choices: Partial<Record<ChoiceKey, string>>
  nextReviewDate: string
}

/** GET /api/reviews/today. items가 비고 restCount가 1 이상이면 오늘 복습을 마친 것이다 */
export interface TodayReviews {
  items: ReviewItem[]
  restCount: number
}

/** POST /api/reviews/{reviewId}/answer. round는 받은 값을 그대로 보낸다 */
export interface ReviewAnswerRequest {
  reviewId: number
  round: number
  choice: Choice
  elapsedMs: number | null
}

export interface WordCard {
  wordId: number
  word: string
  meaning: string
  example: string | null
  exampleMeaning: string | null
}

/** 답을 낸 뒤에만 온다 (API명세서 7-2) */
export interface WordResult {
  choice: ChoiceKey
  correct: boolean
  answer: ChoiceKey
  wordId: number
  meaning: string
  example: string | null
  exampleMeaning: string | null
  nextReviewDate: string | null
}

/** result가 null이면 정답, 뜻, 예문이 어디에도 없다 */
export interface WordItem {
  itemId: number
  word: string
  choices: Record<ChoiceKey, string>
  result: WordResult | null
}

/** POST /api/words/today */
export interface WordTest {
  date: string
  items: WordItem[]
}

/** GET /api/words */
export interface WordPage {
  items: WordCard[]
  page: number
  hasNext: boolean
}

/** 어휘에는 "모르겠어요"가 없다 */
export interface WordAnswerRequest {
  itemId: number
  choice: ChoiceKey
  elapsedMs: number | null
}
