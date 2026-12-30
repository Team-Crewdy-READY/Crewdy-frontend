import { Outlet } from 'react-router'
import { useMe } from '@/features/account/queries'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

/** 어느 화면을 열든 GET /api/me를 먼저 부른다 (API명세서 1-1). 역할별 가드는 M1에서 로그인과 함께 여기에 더한다. */
export function AppRoot() {
  const me = useMe()
  if (me.isPending) return <LoadingState />
  if (me.isError) return <ErrorState onRetry={() => me.refetch()} />
  return <Outlet />
}
