import { request } from '@/shared/api/client'
import type { Analysis } from './types'

export const getAnalysis = () => request<Analysis>('GET', '/api/me/analysis')
