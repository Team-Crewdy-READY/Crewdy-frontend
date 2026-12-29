import { useQuery } from '@tanstack/react-query'
import { getAnalysis } from './api'

export const analysisKey = ['analysis'] as const

export const useAnalysis = () => useQuery({ queryKey: analysisKey, queryFn: getAnalysis })
