import { request } from '@/shared/api/client'
import type { AnswerRequest, AnswerResult, Lesson, Plan, Progress, StudySet } from './types'

/** 여러 번 불러도 같은 세트를 준다. */
export const openTodayStudy = () => request<StudySet>('POST', '/api/study/today')

export const submitAnswer = ({ itemId, ...body }: AnswerRequest) =>
  request<AnswerResult>('POST', `/api/study/items/${itemId}/answer`, body)

export const getProgress = () => request<Progress>('GET', '/api/me/progress')

export const getPlan = () => request<Plan>('GET', '/api/me/plan')

export const getTodayLessons = () => request<{ items: Lesson[] }>('GET', '/api/lessons/today')
