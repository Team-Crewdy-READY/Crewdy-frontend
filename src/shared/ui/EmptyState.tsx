import type { ReactNode } from 'react'

interface EmptyStateProps {
  /** 왜 비었는지 */
  message: string
  /** 다음 행동 버튼. 빈 화면에는 꼭 둔다 (코드컨벤션_FE 1장) */
  action: ReactNode
}

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <p>{message}</p>
      {action}
    </div>
  )
}
