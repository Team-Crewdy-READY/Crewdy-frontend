import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { madeCount, todayState } from './homeState'
import { useTodayStudy } from './queries'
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
      {study.isError && <ErrorState message="오늘의 문제를 불러오지 못했어요" onRetry={() => study.refetch()} />}
      {study.isSuccess && <TodayContent set={study.data} />}
    </section>
  )
}

function TodayContent({ set }: { set: StudySet }) {
  const navigate = useNavigate()
  const state = todayState(set)
  const bigButton = (label: string, to: string) => (
    <Button className="w-full py-4" onClick={() => navigate(to)}>
      {label}
    </Button>
  )
  if (state.kind === 'empty') return <EmptyState message="새로 풀 문제가 없어요" action={bigButton('오답 복습 하기', '/reviews')} />

  const made = madeCount(set)
  return (
    <>
      {made < set.requestedCount && <p className="rounded-lg bg-notice-bg p-3 text-small text-notice">새 문제가 모자라 오늘은 {made}문제예요</p>}
      {state.kind === 'done' ? (
        <>
          <p className="font-bold text-primary">오늘의 학습 완료</p>
          <p>
            {state.total}문제 중 {state.correct}문제 맞혔어요
          </p>
          {bigButton('오늘 결과 보기', '/study/result')}
        </>
      ) : (
        <>
          <p>
            새 문제 {state.done}/{state.total}
            {state.kind === 'solving' && ` · 남은 문제 ${state.left}개`}
          </p>
          {bigButton(state.kind === 'solving' ? '이어 풀기' : '오늘의 학습 시작', '/study')}
        </>
      )}
    </>
  )
}
