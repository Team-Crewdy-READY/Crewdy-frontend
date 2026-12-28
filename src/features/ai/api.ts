import { request } from '@/shared/api/client'
import type { Plan } from './types'

export const getPlan = () => request<Plan>('GET', '/api/me/plan')
