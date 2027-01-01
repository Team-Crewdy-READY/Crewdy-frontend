import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Outlet } from 'react-router'
import { useMe } from '@/features/account/queries'
import { dropOldDraft } from '@/features/learning/draft'
import { isLoggedOut } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { focusOnShow } from '@/shared/ui/focusOnShow'
import { LoadingState } from '@/shared/ui/LoadingState'
import { LearnerLayout } from './LearnerLayout'

/** 어느 화면을 열든 GET /api/me를 먼저 부른다 (API명세서 1-1). 역할은 ForRole이 본다 */
export function AppRoot() {
  const me = useMe()
  if (me.isPending) return <LoadingState />
  // 곧 로그인 화면으로 옮긴다 (queryClient.ts). 그 전에 오류 화면이 잠깐 보이지 않게 한다
  if (isLoggedOut(me.error)) return <LoadingState />
  // 이미 받은 것이 있으면 다시 부르다 실패해도 보던 화면을 둔다. 내리면 고르던 답과 넣던 값이 사라진다 (API명세서 1-6)
  if (!me.data) return <ErrorState onRetry={() => me.refetch()} />
  // 다른 탭에서 계정이 바뀌면 화면이 들고 있던 것까지 버리고 새로 연다
  return <Screen key={me.data.accountId} today={me.data.today} />
}

/** 다시 로그인하는 사이 날짜가 바뀌어 고르던 답을 지웠으면 먼저 알린다. 로그인 화면을 거치지 않고 뒤로 와도 같다 */
function Screen({ today }: { today: string }) {
  const queryClient = useQueryClient()
  // 안의 화면이 지난 답을 읽기 전에 지워야 해서 effect가 아니라 처음 그릴 때 한다
  const [dropped, setDropped] = useState(() => dropOldDraft(queryClient, today))
  if (!dropped) return <Outlet />
  return (
    <LearnerLayout>
      <div className="flex flex-col items-center gap-4 py-8 text-center break-keep">
        <h1 ref={focusOnShow} tabIndex={-1} className="text-title outline-none">
          날짜가 바뀌었어요
        </h1>
        <p>고르던 답은 지난 문제의 것이라 지웠어요.</p>
        <Button onClick={() => setDropped(false)}>계속하기</Button>
      </div>
    </LearnerLayout>
  )
}
