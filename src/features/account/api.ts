import { request } from '@/shared/api/client'
import type { Goal, Me } from './types'

export const getMe = () => request<Me>('GET', '/api/me')

/** 바꾼 칸만 보낸다. 모두 건너뛰면 {} (API명세서 2장) */
export const saveGoal = (changes: Partial<Goal>) => request<Me>('PUT', '/api/me/goal', changes)
