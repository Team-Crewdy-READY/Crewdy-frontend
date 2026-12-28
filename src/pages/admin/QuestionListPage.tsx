import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function QuestionListPage() {
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-title">문제 목록</h1>
      <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/')}>홈으로</Button>} />
    </>
  )
}
