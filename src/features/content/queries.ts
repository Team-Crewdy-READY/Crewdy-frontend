import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/client'
import { changeQuestionStatus, getQuestion, getQuestions, getQuestionStock } from './api'
import type { QuestionFilter } from './types'

/** 목록, 문제 하나, 안 푼 문제 수가 모두 이 키 아래에 있다 */
const contentKey = ['content'] as const

/** 쪽을 넘기는 동안 앞의 목록을 남긴다 */
export const useQuestions = (filter: QuestionFilter) =>
  useQuery({ queryKey: [...contentKey, 'questions', filter], queryFn: () => getQuestions(filter), placeholderData: keepPreviousData })

export const useQuestion = (questionId: number) =>
  useQuery({ queryKey: [...contentKey, 'question', questionId], queryFn: () => getQuestion(questionId) })

export const useQuestionStock = () => useQuery({ queryKey: [...contentKey, 'stock'], queryFn: getQuestionStock })

export function useChangeQuestionStatus() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: contentKey })
  return useMutation({
    mutationFn: changeQuestionStatus,
    onSuccess: refresh,
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return refresh()
    },
  })
}
