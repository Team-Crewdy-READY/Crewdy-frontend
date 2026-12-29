import { ErrorState } from '@/shared/ui/ErrorState'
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
            {reason.type} <span className="text-small text-muted">({weakLabel(reason)})</span>
          </p>
          <p className="text-small">
            {reason.solved}문제 중 {reason.correct}개 정답이라 {reason.picked}문제 넣었어요
          </p>
        </div>
      ))}
      {needsProgress && progress.isPending && <LoadingState />}
      {needsProgress && progress.isError && <ErrorState onRetry={() => progress.refetch()} />}
      {needsProgress && progress.isSuccess && <p>{noWeakMessage(progress.data)}</p>}
      {rest.length > 0 && (
        <details>
          <summary className="min-h-touch cursor-pointer content-center text-small text-primary">
            {weak.length > 0 ? '적게 푼 유형' : '유형'} {rest.length}개에서 {rest.reduce((sum, { picked }) => sum + picked, 0)}문제
          </summary>
          <ul className="text-small">
            {rest.map(({ type, picked }) => (
              <li key={type}>
                {type} {picked}문제
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
