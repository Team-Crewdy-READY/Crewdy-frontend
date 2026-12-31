import { type ReactNode, useEffect, useId, useState } from 'react'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { isWaiting, useAnalysis } from './queries'

const GIVE_UP_MS = 20_000

interface AnalysisCardProps {
  /** 꺼져 있는데 AI 글이 오면 끄기 전에 받은 글이다 (D-095) */
  aiConsent: boolean
  /** 이날의 분석만 보인다. 없으면 가장 최근 것을 그 날짜와 함께 보인다 */
  expectedDate?: string
  /** 20초를 기다려도 안 왔을 때의 말 */
  giveUpMessage: string
  /** 틀린 문제는 learning이 보이므로 화면이 넘긴다 */
  renderWrongAnswers: (answerIds: number[]) => ReactNode
}

export function AnalysisCard({ aiConsent, expectedDate, giveUpMessage, renderWrongAnswers }: AnalysisCardProps) {
  const [gaveUp, setGaveUp] = useState(false)
  const [open, setOpen] = useState(false)
  const answersId = useId()
  const { data, isPending, refetch } = useAnalysis(!gaveUp, expectedDate)

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS)
    return () => clearTimeout(timer)
  }, [])

  if (!data || data.status === 'NONE' || data.status === 'PENDING' || isWaiting(data, expectedDate)) {
    return (
      <Card title="취약점 분석">
        {isPending ? (
          <LoadingState />
        ) : !data ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (
          <output className="flex items-center gap-2 text-small text-muted">
            {data.status !== 'NONE' && !gaveUp && (
              <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-line border-t-primary motion-safe:animate-spin" />
            )}
            {data.status === 'NONE' ? '아직 약한 유형을 찾는 중이에요' : gaveUp ? giveUpMessage : '분석하고 있어요'}
          </output>
        )}
      </Card>
    )
  }

  const [, month, day] = data.date.split('-').map(Number)
  const byAi = data.status === 'READY'
  const answerIds = data.points.flatMap(({ wrongAnswerIds }) => wrongAnswerIds)
  return (
    <Card
      title={`${month}월 ${day}일 학습 분석`}
      badge={
        <span className="flex gap-1">
          <Badge>{byAi ? 'AI 분석' : '기본 분석'}</Badge>
          {/* M0의 문장은 미리 써 둔 것이다 */}
          <Badge tone="plain">예시</Badge>
        </span>
      }
    >
      {byAi && !aiConsent && <p className="text-small text-muted">AI 분석을 끄기 전에 만든 글이에요</p>}
      <p>{data.summary}</p>
      {data.points.map(({ type, finding, action, lesson }) => (
        <div key={type} className="flex flex-col gap-2 text-small">
          <p>
            <span className="font-bold">{type}</span> · {finding}
          </p>
          <p className="rounded-lg bg-selected p-3 text-primary-hover">
            <span className="font-bold">할 일:</span> {action}
          </p>
          {/* M0에는 여는 화면이 없어 누를 수 없다 */}
          {lesson && <p className="text-muted">개념 자료 · {lesson.title}</p>}
        </div>
      ))}
      {answerIds.length > 0 && (
        <>
          <Button variant="secondary" className="self-start" aria-expanded={open} aria-controls={answersId} onClick={() => setOpen(!open)}>
            틀린 문제 해설
            <span className={open ? '-rotate-90' : 'rotate-90'}>
              <Icon name="arrow" />
            </span>
          </Button>
          <div id={answersId} hidden={!open}>
            {open && renderWrongAnswers(answerIds)}
          </div>
        </>
      )}
      <p className="text-small text-muted">{byAi ? 'AI가 쓴 글이라 틀릴 수 있어요' : 'AI 대신 정해진 문장으로 보여 드려요'}</p>
    </Card>
  )
}
