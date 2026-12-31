import { Navigate, useNavigate } from 'react-router'
import { ClosingNotice } from '@/features/learning/ClosingNotice'
import { useDropDraft } from '@/features/learning/draft'
import { QuestionPlayer } from '@/features/learning/QuestionPlayer'
import { useSubmitAnswer, useTodayStudy } from '@/features/learning/queries'
import { useSolvingSet } from '@/features/learning/solvingSet'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { SolvingFrame } from '@/shared/ui/SolvingFrame'

export function StudyPage() {
  const navigate = useNavigate()
  const study = useTodayStudy()
  const submitAnswer = useSubmitAnswer()
  const set = study.data && { date: study.data.date, items: study.data.items.filter((one) => !one.excluded) }
  const { date, items, item, stopped, isClosed, reopen, submit, next } = useSolvingSet(set, async () => ({ data: (await study.refetch()).data }))
  // 풀 문제가 남지 않았으면 되살릴 답도 없다
  useDropDraft(items !== undefined && !item)

  function goNext() {
    if (!next()) navigate('/study/result')
  }

  function content() {
    if (stopped === 'SET_CLOSED') return <EmptyState message="날짜가 바뀌었어요" action={<Button pending={study.isFetching} onClick={reopen}>오늘의 학습 열기</Button>} />
    if (stopped === 'QUESTION_HIDDEN') return <EmptyState message="빠진 문제예요" action={<Button onClick={goNext}>다음 문제</Button>} />
    if (study.isPending || (isClosed && study.isFetching)) return <LoadingState />
    if (!date || !items || isClosed) return <ErrorState onRetry={() => study.refetch()} />
    if (items.length === 0) {
      return <EmptyState message="오늘 풀 새 문제가 없어요" action={<Button onClick={() => navigate('/reviews')}>복습으로 가기</Button>} />
    }
    if (!item) return <Navigate to="/study/result" replace />
    return (
      <>
        <p className="text-small text-muted">빈칸에 들어갈 가장 알맞은 표현을 선택해 주세요.</p>
        <QuestionPlayer
          key={item.itemId}
          question={item}
          questionKey={`study-${item.itemId}`}
          date={date}
          number={items.indexOf(item) + 1}
          onSubmit={(choice, elapsedMs) => submit(item.itemId, () => submitAnswer.mutateAsync({ itemId: item.itemId, choice, elapsedMs }))}
          onNext={goNext}
        />
      </>
    )
  }

  return (
    <>
      <ClosingNotice />
      <SolvingFrame
        label="오늘의 학습"
        title="문제 풀이"
        onExit={() => navigate('/')}
        progress={items && { done: items.filter(({ result }) => result).length, total: items.length }}
      >
        {content()}
      </SolvingFrame>
    </>
  )
}
