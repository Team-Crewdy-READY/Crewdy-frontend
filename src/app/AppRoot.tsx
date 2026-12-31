import { Outlet } from 'react-router'
import { useMe } from '@/features/account/queries'
import { isLoggedOut } from '@/shared/api/client'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

/** 어느 화면을 열든 GET /api/me를 먼저 부른다 (API명세서 1-1). 역할별 가드는 로그인 양식과 함께 여기에 더한다 (Crewdy-toeic-docs#171). */
export function AppRoot() {
  const me = useMe()
  if (me.isPending) return <LoadingState />
  // 곧 로그인 화면으로 옮긴다 (queryClient.ts). 그 전에 오류 화면이 잠깐 보이지 않게 한다
  if (isLoggedOut(me.error)) return <LoadingState />
  if (me.isError) return <ErrorState onRetry={() => me.refetch()} />
  // 다른 탭에서 계정이 바뀌면 화면이 들고 있던 것까지 버리고 새로 연다
  return <Outlet key={me.data.accountId} />
}
