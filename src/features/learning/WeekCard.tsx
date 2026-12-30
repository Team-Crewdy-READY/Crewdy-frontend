import { Card } from '@/shared/ui/Card'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { usePlan } from './queries'
import { RateBar } from './RateBar'
import type { Progress } from './types'

/** 이번 주에 해결한 문제와 목표에 들어간 문제를 나눠 보인다 (D-043) */
export function WeekCard({ progress }: { progress: Progress }) {
  const { data: plan, isPending, isError, refetch } = usePlan()
  return (
    <Card title="이번 주">
      <div>
        <p className="flex items-baseline justify-between gap-2 font-bold">
          이번 주에 해결한 문제 <span className="text-title text-primary-hover tabular-nums">{progress.solvedThisWeek}</span>
        </p>
        <p className="text-small text-muted">
          맞힘 {progress.correctThisWeek} · 틀림 {progress.wrongThisWeek}
          {progress.excludedThisWeek > 0 && ` · 채점 제외 ${progress.excludedThisWeek}`}
        </p>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        {isPending && <LoadingState />}
        {!plan && isError && <ErrorState message="이번 주 목표를 불러오지 못했어요" onRetry={() => refetch()} />}
        {plan && (
          <>
            <p className="flex items-baseline justify-between gap-2 font-bold">
              목표에 들어간 문제 <span className="text-primary-hover tabular-nums">{plan.countedThisWeek}</span>
            </p>
            {plan.achievementRate === null ? (
              <p className="text-small text-muted">아직 비교할 기록이 없어요</p>
            ) : (
              <>
                <RateBar label="이번 주 목표" value={plan.countedThisWeek} max={plan.targetThisWeek} />
                <p className="flex flex-wrap justify-between gap-2 text-small">
                  <span className="font-bold text-primary-hover">이번 주 목표 {plan.achievementRate}% 달성</span>
                  <span className="text-muted tabular-nums">
                    {plan.countedThisWeek}/{plan.targetThisWeek}문제
                  </span>
                </p>
              </>
            )}
          </>
        )}
      </div>
      <p className="border-t border-line pt-3 text-small text-muted">
        복습 {progress.reviewedThisWeek}문제 · 어휘 {progress.wordsThisWeek}개
      </p>
    </Card>
  )
}
