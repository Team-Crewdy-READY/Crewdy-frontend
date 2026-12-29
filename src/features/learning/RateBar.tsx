interface RateBarProps {
  label: string
  value: number
  max?: number
  /** 막대의 색 클래스 */
  tone?: string
}

export function RateBar({ label, value, max = 100, tone = 'bg-primary' }: RateBarProps) {
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-selected">
      <progress className="sr-only" aria-label={label} value={value} max={max} />
      <div aria-hidden="true" className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  )
}
