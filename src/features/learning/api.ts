import { request } from '@/shared/api/client'
import type { AnswerRequest, AnswerResult, Lesson, Plan, Progress, ReviewAnswerRequest, StudySet, TodayReviews, WordAnswerRequest, WordPage, WordResult, WordTest } from './types'

/** 여러 번 불러도 같은 세트를 준다. */
export const openTodayStudy = () => request<StudySet>('POST', '/api/study/today')

export const submitAnswer = ({ itemId, ...body }: AnswerRequest) =>
  request<AnswerResult>('POST', `/api/study/items/${itemId}/answer`, body)

export const getProgress = () => request<Progress>('GET', '/api/me/progress')

export const getTodayReviews = () => request<TodayReviews>('GET', '/api/reviews/today')

export const submitReview = ({ reviewId, ...body }: ReviewAnswerRequest) =>
  request<AnswerResult>('POST', `/api/reviews/${reviewId}/answer`, body)

/** 여러 번 불러도 같은 테스트를 준다. */
export const openTodayWords = () => request<WordTest>('POST', '/api/words/today')

export const getWords = (page: number) => request<WordPage>('GET', `/api/words?page=${page}`)

export const submitWord = ({ itemId, ...body }: WordAnswerRequest) =>
  request<WordResult>('POST', `/api/words/items/${itemId}/answer`, body)

export const getPlan = () => request<Plan>('GET', '/api/me/plan')

export const getTodayLessons = () => request<{ items: Lesson[] }>('GET', '/api/lessons/today')
