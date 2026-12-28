import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function StudyResultPage() {
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-title">오늘 결과</h1>
      <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/progress')}>내 학습 현황 보기</Button>} />
    </>
  )
}
