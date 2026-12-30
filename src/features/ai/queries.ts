import { useQuery } from '@tanstack/react-query'
import { getAnalysis } from './api'
import type { Analysis } from './types'

export const analysisKey = ['analysis'] as const

const POLL_MS = 2_000

/** 아직 만드는 중이다. expectedDate가 있으면 그날 것이 아닌 분석도 기다린다 (화면설계 3-4) */
export const isWaiting = ({ status, date }: Analysis, expectedDate?: string) =>
  status === 'PENDING' || (date !== null && expectedDate !== undefined && date !== expectedDate)

export const useAnalysis = (polling: boolean, expectedDate?: string) =>
  useQuery({
    queryKey: analysisKey,
    queryFn: getAnalysis,
    refetchInterval: ({ state: { status, data } }) => (polling && status === 'success' && data && isWaiting(data, expectedDate) ? POLL_MS : false),
  })
