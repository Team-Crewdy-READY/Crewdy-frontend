import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function GoalPage() {
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-title">목표 설정</h1>
      <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/')}>홈으로 가기</Button>} />
    </>
  )
}
