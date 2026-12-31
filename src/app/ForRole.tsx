import { Outlet, useNavigate } from 'react-router'
import { firstPath } from '@/features/account/firstPath'
import { LogoutButton } from '@/features/account/LogoutButton'
import { useMe } from '@/features/account/queries'
import type { Role } from '@/features/account/types'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { LearnerLayout } from './LearnerLayout'

/** 역할이 다르면 화면을 열지 않는다 (D-096). 권한은 서버가 막고, 이것은 안내다 */
export function ForRole({ only }: { only: Role }) {
  const navigate = useNavigate()
  const mine = useMe().data?.role
  if (!mine) return null
  if (mine === only) return <Outlet />
  return (
    <LearnerLayout>
      <h1 className="text-title">볼 수 없는 화면이에요</h1>
      <EmptyState
        message="지금 로그인한 계정으로는 열 수 없어요"
        // 운영 관리자는 아직 갈 화면이 없다
        action={mine === 'OPS_ADMIN' ? <LogoutButton /> : <Button onClick={() => navigate(firstPath[mine])}>첫 화면으로</Button>}
      />
    </LearnerLayout>
  )
}
