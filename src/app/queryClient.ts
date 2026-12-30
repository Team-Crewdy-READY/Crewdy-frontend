import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import type { createMemoryRouter } from 'react-router'
import { meKey } from '@/features/account/queries'
import type { Me } from '@/features/account/types'
import { draftKey, keepDraft } from '@/features/learning/draft'
import type { LoginState } from '@/pages/LoginPage'
import { isLoggedOut } from '@/shared/api/client'

/** 어느 요청이든 로그인이 끝났으면 로그인 화면으로 보낸다 (API명세서 1-6) */
export function createQueryClient(router: Pick<ReturnType<typeof createMemoryRouter>, 'state' | 'navigate'>) {
  function onError(error: Error) {
    const { pathname, search } = router.state.location
    // 여러 요청이 함께 401이어도 한 번만 보낸다
    if (!isLoggedOut(error) || pathname === '/login') return
    keepDraft(queryClient)
    const state: LoginState = { from: pathname + search, accountId: queryClient.getQueryData<Me>(meKey)?.accountId ?? null }
    void router.navigate('/login', { replace: true, state })
  }
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    // 다시 시도는 화면의 버튼으로 한다. 자동으로 되풀이하면 오류가 늦게 보인다.
    defaultOptions: { queries: { retry: false } },
  })
  // 로그인 화면에 오래 있어도 고르던 답이 남는다
  queryClient.setQueryDefaults(draftKey, { gcTime: Infinity })
  return queryClient
}
