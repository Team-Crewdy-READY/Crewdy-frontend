import { request } from '@/shared/api/client'
import type { Me } from './types'

export const getMe = () => request<Me>('GET', '/api/me')
