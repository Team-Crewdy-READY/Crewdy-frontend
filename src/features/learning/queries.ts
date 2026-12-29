import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/client'
import { getPlan, getProgress, getTodayLessons, openTodayStudy, submitAnswer } from './api'

export const todayStudyKey = ['study', 'today'] as const

export const useTodayStudy = () => useQuery({ queryKey: todayStudyKey, queryFn: openTodayStudy })

export const progressKey = ['progress'] as const

export const useProgress = (enabled = true) => useQuery({ queryKey: progressKey, queryFn: getProgress, enabled })

export const planKey = ['plan'] as const

export const usePlan = () => useQuery({ queryKey: planKey, queryFn: getPlan })

export const todayLessonsKey = ['lessons', 'today'] as const

export const useTodayLessons = () => useQuery({ queryKey: todayLessonsKey, queryFn: getTodayLessons })

export function useSubmitAnswer() {
  const queryClient = useQueryClient()
  // 답을 내면 세트와 현황이 함께 바뀐다
  const refresh = () =>
    Promise.all([todayStudyKey, progressKey].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  return useMutation({
    mutationFn: submitAnswer,
    onSuccess: refresh,
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return refresh()
    },
  })
}
