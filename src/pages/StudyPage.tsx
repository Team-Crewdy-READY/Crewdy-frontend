import { useNavigate } from 'react-router'
import { useTodayStudy } from '@/features/learning/queries'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { SolvingFrame } from '@/shared/ui/SolvingFrame'

export function StudyPage() {
  const navigate = useNavigate()
  const study = useTodayStudy()
  const items = study.data?.items.filter((item) => !item.excluded)
  return (
    <SolvingFrame
      label="오늘의 학습"
      title="문제 풀이"
      onExit={() => navigate('/')}
      progress={items && { done: items.filter((item) => item.result).length, total: items.length }}
    >
      {study.isPending && <LoadingState />}
      {study.isError && <ErrorState onRetry={() => study.refetch()} />}
      {items && (
        <EmptyState message="화면을 준비하고 있어요" action={<Button onClick={() => navigate('/study/result')}>오늘 결과 보기</Button>} />
      )}
    </SolvingFrame>
  )
}
