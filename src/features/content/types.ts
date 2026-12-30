/** DRAFT와 REJECTED는 AI 문제가 생기는 M2부터 나온다 */
export type QuestionStatus = 'PUBLISHED' | 'HIDDEN'
export type HiddenReasonCode = 'WRONG_ANSWER' | 'WRONG_CONTENT' | 'RIGHTS' | 'OTHER'
type ChoiceKey = 'A' | 'B' | 'C' | 'D'

/** 목록에는 정답과 해설이 없다 (API명세서 8-1) */
export interface QuestionSummary {
  questionId: number
  code: string
  part: number
  type: string
  level: number
  source: 'PARTNER' | 'AI'
  status: QuestionStatus
  sentence: string
  openReportCount: number
}

export interface QuestionPage {
  items: QuestionSummary[]
  page: number
  hasNext: boolean
}

/** 거르는 값은 모두 넣지 않아도 된다 */
export interface QuestionFilter {
  part?: number
  type?: string
  status?: QuestionStatus
  page?: number
}

export interface QuestionDetail extends QuestionSummary {
  choices: Partial<Record<ChoiceKey, string>>
  answer: ChoiceKey
  explanation: string
  /** 오답 이유가 하나도 없으면 {}다 */
  choiceReasons: Partial<Record<ChoiceKey, string>>
  translation: string | null
  provider: string
  /** ALLOWED가 아니면 다시 공개할 수 없다 */
  permissionStatus: 'UNCHECKED' | 'ALLOWED' | 'STOPPED'
  hidden: { reasonCode: HiddenReasonCode; reason: string; at: string } | null
  replacementCode: string | null
  /** 푼 사람의 수. 누구인지는 알리지 않는다 (D-025) */
  solvedCount: number
  version: number
}

/** 숨길 때만 reasonCode를 넣는다 */
export type StatusChange =
  | { status: 'HIDDEN'; reasonCode: HiddenReasonCode; reason: string }
  | { status: 'PUBLISHED'; reason: string }

export interface QuestionStock {
  /** 최근 7일에 학습한 사람. 5명보다 적으면 평균이 모두 null이다 */
  activeLearnerCount: number
  items: { part: number; type: string; level: number; publishedCount: number; lowUnsolvedAverage: number | null }[]
}
