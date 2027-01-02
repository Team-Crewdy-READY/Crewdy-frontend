import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { madeCount, nextTask, todayState } from './homeState'
import { useTodayReviews, useTodayStudy, useTodayWords } from './queries'
import type { StudySet } from './types'

/** 홈에서 가장 큰 버튼. 지금 할 일 하나만 보인다 (화면설계 3-2) */
export function TodayCard() {
  const study = useTodayStudy()
  return (
    <section aria-labelledby="today-title" className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <h2 id="today-title" className="font-bold">
        오늘의 학습
      </h2>
      {study.isPending && <LoadingState />}
      {/* 이미 받은 것이 있으면 다시 부르다 실패해도 둔다 (API명세서 1-6) */}
      {!study.data && study.isError && <ErrorState message="오늘의 문제를 불러오지 못했어요" onRetry={() => study.refetch()} />}
      {study.data && <TodayContent set={study.data} opened={study.isSuccess} />}
    </section>
  )
}

/** opened: 오늘 세트를 열었다. 복습과 어휘는 그다음에만 부른다 (API명세서 4-1, 7-2) */
function TodayContent({ set, opened }: { set: StudySet; opened: boolean }) {
  const navigate = useNavigate()
  const reviews = useTodayReviews(opened)
  const words = useTodayWords(opened)
  const state = todayState(set)
  const bigButton = (label: string, to: string) => (
    <Button className="w-full py-4" onClick={() => navigate(to)}>
      {label}
    </Button>
  )
  const nextButton = (kind: 'done' | 'empty') => {
    if (reviews.isLoading || words.isLoading) return <LoadingState />
    const { label, to } = nextTask(kind, reviews.data, words.data)
    return bigButton(label, to)
  }
  if (state.kind === 'empty') return <EmptyState message="새로 풀 문제가 없어요" action={nextButton('empty')} />

  const made = madeCount(set)
  return (
    <>
      {made < set.requestedCount && <p className="rounded-lg bg-notice-bg p-3 text-small text-notice">새 문제가 모자라 오늘은 {made}문제예요</p>}
      {state.kind === 'done' ? (
        <>
          <p className="font-bold">오늘의 학습 완료</p>
          <p className="text-small text-muted">
            {state.total}문제 중 {state.correct}문제 맞혔어요
          </p>
          {nextButton('done')}
        </>
      ) : (
        <>
          <p className="text-small text-muted">
            새 문제{' '}
            <span className="font-bold text-text tabular-nums">
              {state.done}/{state.total}
            </span>
            {state.kind === 'solving' && ` · 남은 문제 ${state.left}개`}
          </p>
          {bigButton(state.kind === 'solving' ? '이어 풀기' : '오늘의 학습 시작', '/study')}
        </>
      )}
    </>
  )
}
