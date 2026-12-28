import type { Me } from '@/features/account/types'
import type { MockHandler } from './handler'

/** 가상데이터 4장의 L1. 오늘은 2027-01-13로 고정한다. */
export const me: Me = {
  accountId: 1,
  name: '김토익',
  role: 'LEARNER',
  aiConsent: true,
  goal: null,
  today: '2027-01-13',
  demo: false,
}

export const accountHandlers: MockHandler[] = [{ method: 'GET', path: '/api/me', handle: () => me }]
