import type { Role } from './types'

/** 역할마다 처음 보일 화면 (D-096) */
// shortcut: 운영 관리자의 화면은 M2에 정한다. 그때 routes.tsx의 역할과 함께 고친다
export const firstPath: Record<Role, string> = { LEARNER: '/', CONTENT_ADMIN: '/admin/questions', OPS_ADMIN: '/' }
