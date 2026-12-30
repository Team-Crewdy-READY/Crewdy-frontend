import { type ReactNode, useId } from 'react'

interface CardProps {
  title: string
  /** 제목 옆의 작은 표시 */
  badge?: ReactNode
  children: ReactNode
}

export function Card({ title, badge, children }: CardProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={titleId} className="font-bold">
          {title}
        </h2>
        {badge}
      </div>
      {children}
    </section>
  )
}
