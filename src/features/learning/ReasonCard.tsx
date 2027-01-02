import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { noWeakMessage, weakLabel } from './homeState'
import { useProgress, useTodayStudy } from './queries'

/** 이 문제가 나온 이유. 세트가 없으면 칸도 없다. */
export function ReasonCard() {
  const reasons = useTodayStudy().data?.typeReasons ?? []
  const weak = reasons.filter(({ reason }) => reason === 'LOW_ACCURACY')
  const rest = reasons.filter(({ reason }) => reason === 'LESS_SOLVED')
  // 찾는 중인지, 낮은 유형이 없는지는 현황으로만 안다 (API명세서 3-1)
  const needsProgress = reasons.length > 0 && weak.length === 0
  const progress = useProgress(needsProgress)
  if (reasons.length === 0) return null

  return (
    <section aria-labelledby="reason-title" className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <h2 id="reason-title" className="font-bold">
        이 문제가 나온 이유
      </h2>
      {weak.map((reason) => (
        <div key={reason.type}>
          <p className="font-bold">
            {reason.type} <span className="text-small text-primary-hover">({weakLabel(reason)})</span>
          </p>
          <p className="text-small text-muted">
            {reason.solved}문제 중 {reason.correct}개 정답이라 {reason.picked}문제 넣었어요
          </p>
        </div>
      ))}
      {needsProgress && progress.isPending && <LoadingState />}
      {needsProgress && !progress.data && progress.isError && <ErrorState onRetry={() => progress.refetch()} />}
      {needsProgress && progress.data && <p className="text-small text-muted">{noWeakMessage(progress.data)}</p>}
      {rest.length > 0 && (
        <details className="group border-t border-line">
          <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-2 py-2 text-small font-bold text-primary [&::-webkit-details-marker]:hidden">
            <span>
              {weak.length > 0 ? '적게 푼 유형' : '유형'} {rest.length}개에서 {rest.reduce((sum, { picked }) => sum + picked, 0)}문제
            </span>
            <span className="rotate-90 group-open:-rotate-90">
              <Icon name="arrow" />
            </span>
          </summary>
          <ul className="flex flex-col gap-2 border-t border-line pt-3 text-small">
            {rest.map(({ type, picked }) => (
              <li key={type} className="flex justify-between gap-2">
                {type} <span className="text-muted">{picked}문제</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
