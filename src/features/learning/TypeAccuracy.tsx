import { useId, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { RateBar } from './RateBar'
import type { Progress, TypeProgress } from './types'

const SHOWN = 3

/** 유형별 정답률. 정답률이 낮은 유형부터 보인다 */
export function TypeAccuracy({ progress: { types, minSolved } }: { progress: Progress }) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  const sorted = types.toSorted((a, b) => (a.accuracy ?? Infinity) - (b.accuracy ?? Infinity))
  return (
    <Card title="유형별 정답률">
      <ul id={listId} className="flex flex-col divide-y divide-line">
        {sorted.slice(0, expanded ? undefined : SHOWN).map((item) => (
          <TypeRow key={item.type} item={item} minSolved={minSolved} />
        ))}
      </ul>
      {sorted.length > SHOWN && (
        <Button variant="secondary" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(!expanded)}>
          {expanded ? '접기' : '펼치기'}
        </Button>
      )}
    </Card>
  )
}

function TypeRow({ item, minSolved }: { item: TypeProgress; minSolved: number }) {
  const { type, solved, accuracy, change, weak, checkMore } = item
  if (accuracy === null) {
    return (
      <li className="flex items-baseline justify-between gap-2 py-3">
        <span className="font-bold">{type}</span>
        <span className="text-small text-muted">
          {solved}/{minSolved}문제 풀었어요
        </span>
      </li>
    )
  }
  return (
    <li className="flex flex-col gap-2 py-3">
      <p className="flex items-baseline justify-between gap-2 font-bold">
        {type}
        <span className="flex items-baseline gap-2">
          <span className="text-primary-hover tabular-nums">{accuracy}%</span>
          <span className="text-small text-muted">{solved}문제</span>
        </span>
      </p>
      <RateBar label={`${type} 정답률`} value={accuracy} tone={weak ? 'bg-wrong' : checkMore ? 'bg-notice' : undefined} />
      <p className="flex flex-wrap items-center gap-2 text-small text-muted">
        {change === null ? '아직 비교할 기록이 없어요' : `지난주보다 ${change > 0 ? '+' : ''}${change}%p`}
        {weak && <span className="rounded-lg bg-wrong-bg px-2 py-1 font-bold text-wrong">약한 유형</span>}
        {checkMore && <span className="rounded-lg bg-notice-bg px-2 py-1 font-bold text-notice">더 확인해 볼 유형</span>}
      </p>
    </li>
  )
}
