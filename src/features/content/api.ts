import { request } from '@/shared/api/client'
import type { QuestionDetail, QuestionFilter, QuestionPage, QuestionStock, StatusChange } from './types'

export function getQuestions(filter: QuestionFilter) {
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(filter)) if (value !== undefined) query.set(name, String(value))
  return request<QuestionPage>('GET', `/api/admin/questions?${query}`)
}

export const getQuestion = (questionId: number) => request<QuestionDetail>('GET', `/api/admin/questions/${questionId}`)

export const changeQuestionStatus = ({ questionId, change }: { questionId: number; change: StatusChange }) =>
  request<QuestionDetail>('PATCH', `/api/admin/questions/${questionId}`, change)

export const getQuestionStock = () => request<QuestionStock>('GET', '/api/admin/question-stock')
