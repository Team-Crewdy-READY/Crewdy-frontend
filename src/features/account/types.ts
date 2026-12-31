export type Role = 'LEARNER' | 'CONTENT_ADMIN' | 'OPS_ADMIN'

export interface Goal {
  targetScore: number | null
  examDate: string | null
  dailyCount: 10 | 20 | 30 | null
}

/** GET /api/me (API명세서 2장) */
export interface Me {
  accountId: number
  name: string
  role: Role
  aiConsent: boolean
  /** 목표를 한 번도 저장하지 않았거나 관리자면 null */
  goal: Goal | null
  /** 서버가 준 오늘 날짜. 기기 시계로 계산하지 않는다 */
  today: string
  demo: boolean
}

export type ConsentBlock =
  | { kind: 'TEXT'; text: string }
  | { kind: 'LIST'; items: { text: string; items: string[] }[] }
  | { kind: 'TABLE'; headers: string[]; rows: string[][] }

/** GET /api/auth/consent. 글은 서버가 준 그대로 보이고 화면이 따로 갖고 있지 않는다 (API명세서 2장) */
export interface Consent {
  version: string
  items: {
    code: 'PRIVACY' | 'AGE_18' | 'AI_ANALYSIS'
    required: boolean
    label: string
    description: string | null
    detail: ConsentBlock[] | null
  }[]
}
