import type { ReactNode } from 'react'

const tones = {
  accent: 'bg-accent text-primary-hover',
  correct: 'bg-correct-bg text-correct',
  wrong: 'bg-wrong-bg text-wrong',
  notice: 'bg-notice-bg text-notice',
  disabled: 'bg-disabled text-disabled-text',
  plain: 'bg-background text-muted',
}

/** 짧은 표시. 12px 글자는 여기에만 쓴다 (화면설계 5장) */
export function Badge({ tone = 'accent', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-badge whitespace-nowrap tabular-nums ${tones[tone]}`}>{children}</span>
}
