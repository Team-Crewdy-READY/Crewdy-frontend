export interface AnalysisPoint {
  part: number
  type: string
  finding: string
  action: string
  /** 그 유형의 개념 자료. 없으면 null */
  lesson: { lessonId: number; title: string } | null
  /** 분석한 세트에서 그 유형을 틀린 본인의 답 번호 */
  wrongAnswerIds: number[]
}

/** GET /api/me/analysis (API명세서 5장). date는 분석한 세트의 날짜라 오늘이 아닐 수 있다 */
export type Analysis =
  | { status: 'NONE'; date: null; summary: null; points: [] }
  | { status: 'PENDING'; date: string; summary: null; points: [] }
  /** READY만 "AI 분석"이고 FALLBACK은 "기본 분석"이다 */
  | { status: 'READY' | 'FALLBACK'; date: string; summary: string; points: AnalysisPoint[] }
