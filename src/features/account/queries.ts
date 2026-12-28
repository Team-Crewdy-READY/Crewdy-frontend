import { useQuery } from '@tanstack/react-query'
import { getMe } from './api'

export const meKey = ['me'] as const

export const useMe = () => useQuery({ queryKey: meKey, queryFn: getMe })
