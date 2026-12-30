import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ClosingNotice } from '@/features/learning/ClosingNotice'
import { useDropDraft } from '@/features/learning/draft'
import { QuestionPlayer } from '@/features/learning/QuestionPlayer'
import { useSubmitAnswer, useTodayStudy } from '@/features/learning/queries'
import type { Choice } from '@/features/learning/types'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { SolvingFrame } from '@/shared/ui/SolvingFrame'

export function StudyPage() {
  const navigate = useNavigate()
  const study = useTodayStudy()
  const submitAnswer = useSubmitAnswer()
  // 채점하면 목록이 새로 와서 "안 푼 첫 문제"가 바뀐다. 다음 문제를 누를 때까지 풀던 문제에 머문다
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [dayChanged, setDayChanged] = useState(false)

  const items = study.data?.items.filter((item) => !item.excluded)
  const item = items?.find(({ itemId }) => itemId === currentId) ?? items?.find(({ result }) => !result)
  // 풀 문제가 남지 않았으면 되살릴 답도 없다
  useDropDraft(items !== undefined && !item)

  async function submit(itemId: number, choice: Choice, elapsedMs: number | null) {
    setCurrentId(itemId)
    try {
      return await submitAnswer.mutateAsync({ itemId, choice, elapsedMs })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'SET_CLOSED') setDayChanged(true)
      if (error instanceof ApiError && error.code === 'ALREADY_ANSWERED') {
        // 답은 저장됐는데 응답만 끊겼다. 처음 낸 답과 채점을 보인다 (API명세서 1-6)
        const saved = (await study.refetch()).data?.items.find((one) => one.itemId === itemId)?.result
        if (saved) return saved
      }
      throw error
    }
  }

  function next() {
    const nextItem = items?.find(({ itemId, result }) => !result && itemId !== item?.itemId)
    if (nextItem) setCurrentId(nextItem.itemId)
    else navigate('/study/result')
  }

  function content() {
    if (dayChanged) {
      return <EmptyState message="날짜가 바뀌었어요" action={<Button onClick={() => setDayChanged(false)}>오늘의 학습 열기</Button>} />
    }
    if (study.isPending) return <LoadingState />
    if (!study.data || !items) return <ErrorState onRetry={() => study.refetch()} />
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
          date={study.data.date}
          number={items.indexOf(item) + 1}
          onSubmit={(choice, elapsedMs) => submit(item.itemId, choice, elapsedMs)}
          onNext={next}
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
