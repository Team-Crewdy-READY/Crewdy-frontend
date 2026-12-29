export type ChoiceKey = 'A' | 'B' | 'C' | 'D'
/** "모르겠어요"는 DONT_KNOW (D-047) */
export type Choice = ChoiceKey | 'DONT_KNOW'
export type Cause = 'TRAP' | 'VOCA' | 'GRAMMAR' | 'RUSHED' | 'CONCEPT' | 'UNKNOWN'

/** 답을 낸 뒤에만 온다 (API명세서 3-2) */
export interface AnswerResult {
  answerId: number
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

/** GET /api/me/progress (API명세서 5장). 화면에서 쓰는 칸만 적는다. 나머지는 내 학습 현황에서 더한다 */
export interface Progress {
  types: { part: number; type: string; solved: number }[]
  /** 정답률을 보이는 데 필요한 푼 수 */
  minSolved: number
}

export interface AnswerRequest {
  itemId: number
  choice: Choice
  elapsedMs: number | null
}
