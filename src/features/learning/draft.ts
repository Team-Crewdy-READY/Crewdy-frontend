import type { QueryClient } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Choice } from './types'

/** 고르던 답 하나. 조회 결과와 함께 메모리에만 두어, 계정이 바뀌면 app/queryClient.ts가 같이 지운다 (Crewdy-toeic-docs#168) */
interface Draft {
  /** 어느 문제인지. 예: study-31 */
  question: string
  /** 그 문제를 낼 수 있는 날 (서버가 준 날짜). 날이 바뀌어도 낼 수 있으면 null */
  date: string | null
  choice: Choice
  /** 고르던 중에 로그인이 끝났다. 이때만 되살린다 */
  loggedOut: boolean
}

export const draftKey = ['draft'] as const

const readDraft = (queryClient: QueryClient) => queryClient.getQueryData<Draft>(draftKey)

/** 로그인이 끝났을 때 부른다. 고르던 답이 없으면 아무 일도 없다 */
export const keepDraft = (queryClient: QueryClient) =>
  queryClient.setQueryData<Draft>(draftKey, (draft) => draft && { ...draft, loggedOut: true })

/** 날짜가 바뀌어 고르던 답을 지웠으면 true */
export function dropOldDraft(queryClient: QueryClient, today: string) {
  const draft = readDraft(queryClient)
  if (!draft?.date || draft.date === today) return false
  queryClient.removeQueries({ queryKey: draftKey })
  return true
}

/** 화면을 열 때, 다시 로그인해서 이어 풀 문제. 없으면 null */
export function useResumedQuestion() {
  const queryClient = useQueryClient()
  return useState(() => {
    const draft = readDraft(queryClient)
    return draft?.loggedOut ? draft.question : null
  })[0]
}

/** 고른 답을 들고 있는다. 고르던 중에 로그인이 끝났으면 되살리고, 그냥 나가면 버린다 */
export function useChoice<T extends Choice>(question: string, date: string | null) {
  const queryClient = useQueryClient()
  const [restored] = useState(() => {
    const draft = readDraft(queryClient)
    return draft?.loggedOut && draft.question === question ? (draft.choice as T) : null
  })
  const [choice, setChoice] = useState<T | null>(restored)

  useEffect(() => {
    if (!choice) return
    queryClient.setQueryData<Draft>(draftKey, { question, date, choice, loggedOut: false })
    return () => {
      if (!readDraft(queryClient)?.loggedOut) queryClient.removeQueries({ queryKey: draftKey })
    }
  }, [queryClient, question, date, choice])

  return {
    choice,
    setChoice,
    /** 되살린 답이다. 앞에 쓴 시간을 알 수 없다 */
    restored: restored !== null,
    /** 답을 냈으면 부른다 */
    forget: () => queryClient.removeQueries({ queryKey: draftKey }),
  }
}
