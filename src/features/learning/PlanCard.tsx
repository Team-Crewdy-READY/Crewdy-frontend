import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { usePlan } from './queries'

/** 홈의 이번 주 목표. studyDates는 학습 현황이 준 학습한 날이고, 아직 없으면 그 말만 뺀다. */
export function PlanCard({ studyDates }: { studyDates?: string[] }) {
  const { data: plan, isPending, isError, refetch } = usePlan()
  const rate = plan?.achievementRate ?? null
  return (
    <section aria-labelledby="plan-title" className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <h2 id="plan-title" className="font-bold">
        이번 주 목표 {rate !== null && <span className="text-primary-hover">{rate}% 달성</span>}
      </h2>
      {isPending && <LoadingState />}
      {isError && <ErrorState message="이번 주 목표를 불러오지 못했어요" onRetry={() => refetch()} />}
      {plan && (
        <>
          {rate === null ? (
            <p>아직 비교할 기록이 없어요</p>
          ) : (
            <div className="flex items-center gap-3">
              <progress
                aria-label="이번 주 목표"
                value={plan.countedThisWeek}
                max={plan.targetThisWeek}
                className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-selected [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-selected [&::-webkit-progress-value]:bg-primary"
              />
              <span className="shrink-0 text-small font-bold text-primary-hover tabular-nums">
                {plan.countedThisWeek}/{plan.targetThisWeek}문제
              </span>
            </div>
          )}
          <p className="text-small text-muted">
            {studyDates && `이번 주 ${studyDates.filter((date) => date >= plan.weekStart).length}일 학습 · `}
            집중할 유형: {plan.focusTypes.map(({ type }) => type).join(', ') || '여러 유형 고르게'}
          </p>
        </>
      )}
    </section>
  )
}
