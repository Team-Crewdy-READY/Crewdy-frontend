import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

interface SolvingFrameProps {
  /** 제목 위의 작은 글씨. 예: "오늘의 학습" */
  label: string
  title: string
  onExit: () => void
  /** 푼 수와 전체 수. 문제를 불러오기 전에는 넣지 않는다 */
  progress?: { done: number; total: number }
  children: ReactNode
}

/** 문제를 푸는 동안의 틀. 화면에 이것이 있으면 LearnerLayout이 아래쪽 메뉴를 숨긴다 (화면설계 2장). */
export function SolvingFrame({ label, title, onExit, progress, children }: SolvingFrameProps) {
  return (
    <div data-solving className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-small font-bold text-primary">{label}</p>
          <h1 className="text-title">{title}</h1>
        </div>
        <Button variant="secondary" onClick={onExit}>
          <Icon name="cross" /> 나가기
        </Button>
      </div>
      {progress && (
        <div className="rounded-xl border border-line bg-white px-4 py-3">
          <div className="flex justify-between pb-2 text-small font-bold">
            <span>학습 진행</span>
            <span className="text-primary tabular-nums">
              {progress.done} / {progress.total}
            </span>
          </div>
          <progress
            aria-label="학습 진행"
            value={progress.done}
            max={progress.total}
            className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-selected [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-selected [&::-webkit-progress-value]:bg-primary"
          />
          {/* 확인창을 띄우지 않으므로 나가기 전에 보이게 둔다 (화면설계 2-2) */}
          {progress.total > 0 && <p className="pt-2 text-small text-muted">나가도 낸 답은 남아요</p>}
        </div>
      )}
      {children}
    </div>
  )
}
