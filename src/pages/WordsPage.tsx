import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'

export function WordsPage() {
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-title">어휘</h1>
      <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/')}>홈으로</Button>} />
    </>
  )
}
