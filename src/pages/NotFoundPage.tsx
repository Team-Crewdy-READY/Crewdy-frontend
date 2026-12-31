import { useNavigate } from 'react-router'
import { firstPath } from '@/features/account/firstPath'
import { useMe } from '@/features/account/queries'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function NotFoundPage() {
  const navigate = useNavigate()
  const role = useMe().data?.role ?? 'LEARNER'
  return (
    <>
      <h1 className="text-title">없는 화면이에요</h1>
      <EmptyState message="주소가 바뀌었거나 잘못 들어왔어요" action={<Button onClick={() => navigate(firstPath[role])}>홈으로</Button>} />
    </>
  )
}
