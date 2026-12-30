import { Card } from '@/shared/ui/Card'
import type { Progress } from './types'

/** 유형 묶음 네 개의 첫 결과. 모든 세부 유형의 정답률이 나오면 숨긴다. 묶음은 "약한 유형"이라고 부르지 않는다 (D-058) */
export function FirstResult({ progress }: { progress: Progress }) {
  const { solved, required } = progress.initialDiagnosis
  if (progress.types.every(({ accuracy }) => accuracy !== null)) return null
  if (solved < required) {
    return (
      <Card title="첫 결과 · 아직 확인 중">
        <p className="text-small text-muted">
          첫 {required}문제 중 {solved}문제 풀었어요. {required - solved}문제를 더 풀면 첫 결과가 나와요
        </p>
      </Card>
    )
  }
  return (
    <Card title="첫 결과 · 아직 확인 중">
      <ul className="flex flex-col divide-y divide-line">
        {progress.typeGroups.map((group) => (
          <li key={group.code} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-small">
            <span className="font-bold">{group.name}</span>
            <span className="flex items-baseline gap-2 text-muted">
              {group.accuracy === null ? (
                `${group.solved}/${progress.minSolved}문제 풀었어요`
              ) : (
                <>
                  <span className="font-bold text-primary-hover tabular-nums">{group.accuracy}%</span>
                  {group.solved}문제 중 {group.correct}개
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
