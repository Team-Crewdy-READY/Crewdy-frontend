import { useQuery } from '@tanstack/react-query'
import { getPlan } from './api'

export const planKey = ['plan'] as const

export const usePlan = () => useQuery({ queryKey: planKey, queryFn: getPlan })
