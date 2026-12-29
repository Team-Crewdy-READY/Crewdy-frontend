import { Button } from '@/shared/ui/Button'
import { examLabel } from './examLabel'
import type { Goal } from './types'

interface GoalSummaryProps {
  goal: Goal
  /** 서버가 준 오늘 날짜 */
  today: string
  onEdit: () => void
}

/** 홈의 "시험까지 46일 · 목표 700점". 지난 시험일은 없는 것으로 본다. */
export function GoalSummary({ goal, today, onEdit }: GoalSummaryProps) {
  const parts = [examLabel(goal, today), goal.targetScore !== null && `목표 ${goal.targetScore}점`].filter(Boolean)
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-small text-muted">{parts.join(' · ') || '목표를 정하면 시험까지 남은 날을 보여 드려요'}</p>
      <Button variant="secondary" className="shrink-0" onClick={onEdit}>
        {parts.length > 0 ? '바꾸기' : '목표 정하기'}
      </Button>
    </div>
  )
}
