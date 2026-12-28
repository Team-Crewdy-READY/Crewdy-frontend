import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function ProgressPage() {
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-title">내 학습 현황</h1>
      <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/study')}>오늘의 학습 시작</Button>} />
    </>
  )
}
