import type { QueryClient } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Choice } from './types'

/** 풀던 문제 하나와 고르던 답. 조회 결과와 함께 메모리에만 두어, 계정이 바뀌면 app/queryClient.ts가 같이 지운다 (Crewdy-docs#168) */
interface Draft {
  /** 어느 문제인지. 예: study-31 */
  question: string
  /** 그 문제를 낼 수 있는 날 (서버가 준 날짜). 날이 바뀌어도 낼 수 있으면 null */
  date: string | null
  /** 아직 고르지 않았으면 null */
  choice: Choice | null
  /** 풀던 중에 로그인이 끝났다. 이때만 되살린다 */
  loggedOut: boolean
}

export const draftKey = ['draft'] as const

const readDraft = (queryClient: QueryClient) => queryClient.getQueryData<Draft>(draftKey)

/** 로그인이 끝났을 때 부른다. 풀던 문제가 없으면 아무 일도 없다 */
export const keepDraft = (queryClient: QueryClient) =>
  queryClient.setQueryData<Draft>(draftKey, (draft) => draft && { ...draft, loggedOut: true })

/** 날짜가 바뀌었으면 지운다. 고르던 답을 지웠으면 true */
export function dropOldDraft(queryClient: QueryClient, today: string) {
  const draft = readDraft(queryClient)
  if (!draft?.date || draft.date === today) return false
  queryClient.removeQueries({ queryKey: draftKey })
  return draft.choice !== null
}

/** 화면을 열 때, 다시 로그인해서 이어 풀 문제. 없으면 null */
export function useResumedQuestion() {
  const queryClient = useQueryClient()
  return useState(() => {
    const draft = readDraft(queryClient)
    return draft?.loggedOut ? draft.question : null
  })[0]
}

/** 되살릴 문제를 찾지 못했으면 지운다. 두면 화면을 열 때마다 다시 찾는다 */
export function useDropDraft(notFound: boolean) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (notFound) queryClient.removeQueries({ queryKey: draftKey })
  }, [queryClient, notFound])
}

/** 고른 답을 들고 있는다. 풀던 중에 로그인이 끝났으면 되살리고, 그냥 나가면 버린다 */
export function useChoice<T extends Choice>(question: string, date: string | null) {
  const queryClient = useQueryClient()
  const [restored] = useState(() => {
    const draft = readDraft(queryClient)
    return draft?.loggedOut && draft.question === question ? { choice: draft.choice as T | null } : null
  })
  const [choice, setChoice] = useState<T | null>(restored?.choice ?? null)

  useEffect(() => {
    // 고르기 전에도 적어 둔다. 돌아왔을 때 앞에 쓴 시간을 모른다는 것을 알 수 있다
    queryClient.setQueryData<Draft>(draftKey, { question, date, choice, loggedOut: false })
    return () => {
      if (!readDraft(queryClient)?.loggedOut) queryClient.removeQueries({ queryKey: draftKey })
    }
  }, [queryClient, question, date, choice])

  return {
    choice,
    setChoice,
    /** 로그인이 끝났다가 돌아온 문제다. 앞에 쓴 시간을 알 수 없다 */
    restored: restored !== null,
    /** 답을 냈으면 부른다. 채점이 늦게 와서 이미 다른 문제를 풀고 있으면 그 답은 둔다 */
    forget: () => {
      if (readDraft(queryClient)?.question === question) queryClient.removeQueries({ queryKey: draftKey })
    },
  }
}
