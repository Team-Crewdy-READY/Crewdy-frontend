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
