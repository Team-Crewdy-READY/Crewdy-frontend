import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/client'
import { getPlan, getProgress, getTodayLessons, getTodayReviews, getWords, openTodayStudy, openTodayWords, submitAnswer, submitReview, submitWord } from './api'
import type { StudySet, WordTest } from './types'

export const todayStudyKey = ['study', 'today'] as const

/** 부르면 오늘 세트가 만들어진다. 이미 불러온 세트를 보기만 하려면 enabled를 끈다 */
export const useTodayStudy = (enabled = true) => useQuery({ queryKey: todayStudyKey, queryFn: openTodayStudy, enabled })

export const progressKey = ['progress'] as const

export const useProgress = (enabled = true) => useQuery({ queryKey: progressKey, queryFn: getProgress, enabled })

export const todayReviewsKey = ['reviews', 'today'] as const

/** 오늘 복습은 오늘 세트를 만들 때 함께 고른다. 세트를 연 다음에 enabled를 켠다 (API명세서 4-1) */
export const useTodayReviews = (enabled: boolean) => useQuery({ queryKey: todayReviewsKey, queryFn: getTodayReviews, enabled })

export function useSubmitReview() {
  const queryClient = useQueryClient()
  const refresh = () => Promise.all([todayReviewsKey, progressKey].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  return useMutation({
    mutationFn: submitReview,
    onSuccess: refresh,
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return refresh()
    },
  })
}

export const todayWordsKey = ['words', 'today'] as const

/** 단어의 난이도에 쓸 수준은 오늘 세트를 열 때 정해진다. 세트를 연 다음에 enabled를 켠다 (API명세서 7-2) */
export const useTodayWords = (enabled: boolean) => useQuery({ queryKey: todayWordsKey, queryFn: openTodayWords, enabled })

export const planKey = ['plan'] as const

export const usePlan = () => useQuery({ queryKey: planKey, queryFn: getPlan })

export const todayLessonsKey = ['lessons', 'today'] as const

export const useTodayLessons = () => useQuery({ queryKey: todayLessonsKey, queryFn: getTodayLessons })

export function useSubmitAnswer() {
  const queryClient = useQueryClient()
  // 답을 내면 세트, 현황, 계획이 함께 바뀐다
  const refresh = () =>
    Promise.all([todayStudyKey, progressKey, planKey].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  return useMutation({
    mutationFn: submitAnswer,
    onSuccess: (result, { itemId }) => {
      // 이어서 새로 부르지 못해도 방금 푼 문제를 다시 열지 않게 한다
      queryClient.setQueryData<StudySet>(todayStudyKey, (set) => set && { ...set, items: set.items.map((one) => (one.itemId === itemId ? { ...one, result } : one)) })
      return refresh()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return refresh()
    },
  })
}

/** 단어 카드. 다음 쪽은 fetchNextPage로 부른다 */
export const useWords = () =>
  useInfiniteQuery({
    queryKey: ['words', 'cards'],
    queryFn: ({ pageParam }) => getWords(pageParam),
    initialPageParam: 0,
    getNextPageParam: ({ page, hasNext }) => (hasNext ? page + 1 : undefined),
  })

export function useSubmitWord() {
  const queryClient = useQueryClient()
  const refresh = async () => {
    // 답을 낸 사이에 자정이 지났을 수 있다. 새날의 단어는 오늘 세트를 연 다음에만 부른다 (API명세서 7-2)
    await queryClient.invalidateQueries({ queryKey: todayStudyKey })
    const opened = queryClient.getQueryState(todayStudyKey)?.status === 'success'
    await Promise.all([...(opened ? [todayWordsKey] : []), progressKey].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  }
  return useMutation({
    mutationFn: submitWord,
    onSuccess: (result, { itemId }) => {
      // 이어서 새로 부르지 못해도 방금 낸 답이 결과에서 빠지지 않게 한다
      queryClient.setQueryData<WordTest>(todayWordsKey, (test) => test && { ...test, items: test.items.map((one) => (one.itemId === itemId ? { ...one, result } : one)) })
      return refresh()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return refresh()
    },
  })
}
