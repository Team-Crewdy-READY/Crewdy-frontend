import { Outlet } from 'react-router'
import { useMe } from '@/features/account/queries'
import { isLoggedOut } from '@/shared/api/client'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

/** 어느 화면을 열든 GET /api/me를 먼저 부른다 (API명세서 1-1). 역할별 가드는 로그인 양식과 함께 여기에 더한다 (Crewdy-toeic-docs#171). */
export function AppRoot() {
  const me = useMe()
  // 로그인이 끝났으면 곧 로그인 화면으로 간다 (queryClient.ts)
  if (me.isPending || isLoggedOut(me.error)) return <LoadingState />
  if (me.isError) return <ErrorState onRetry={() => me.refetch()} />
  return <Outlet />
}
