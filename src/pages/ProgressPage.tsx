import { useNavigate } from 'react-router'
import { examLabel } from '@/features/account/examLabel'
import { useMe } from '@/features/account/queries'
import { AnalysisCard } from '@/features/ai/AnalysisCard'
import { causeLabels, MIN_CAUSES } from '@/features/learning/causes'
import { FirstResult } from '@/features/learning/FirstResult'
import { useProgress } from '@/features/learning/queries'
import { StudyTimeCard } from '@/features/learning/StudyTimeCard'
import { TypeAccuracy } from '@/features/learning/TypeAccuracy'
import type { Progress } from '@/features/learning/types'
import { WeekCard } from '@/features/learning/WeekCard'
import { WrongAnswers } from '@/features/learning/WrongAnswers'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

const scoreParts: Record<string, string> = { PART6: 'Part 6', PART7: 'Part 7' }

/** 학습 현황 하나로 그리는 칸. 안 오면 칸마다 알린다 */
const cardTitles = ['이번 주', '학습 시간과 학습한 날', '유형별 정답률', '틀린 원인']

export function ProgressPage() {
  const navigate = useNavigate()
  const me = useMe().data
  const { data: progress, isPending, isError, refetch } = useProgress()
  if (!me) return null
  const exam = examLabel(me.goal, me.today)
  // 다시 불러오기만 실패했으면 전에 받은 값을 그대로 보인다
  const fallback = !progress && isError ? <ErrorState onRetry={() => refetch()} /> : isPending && <LoadingState />
  const solvedNothing = progress?.initialDiagnosis.solved === 0
  return (
    <div className="flex flex-col gap-3 break-keep">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h1 className="text-title">내 학습 현황</h1>
        {exam && <Badge>{exam}</Badge>}
      </div>
      {fallback &&
        cardTitles.map((title) => (
          <Card key={title} title={title}>
            {fallback}
          </Card>
        ))}
      {solvedNothing && (
        <div className="rounded-xl border border-line bg-white p-4">
          <EmptyState message="아직 푼 문제가 없어요" action={<Button onClick={() => navigate('/study')}>오늘의 학습 시작</Button>} />
        </div>
      )}
      {progress && (
        <>
          <WeekCard progress={progress} />
          <StudyTimeCard progress={progress} today={me.today} />
          {!solvedNothing && <FirstResult progress={progress} />}
          <TypeAccuracy progress={progress} />
          <CauseCounts causes={progress.causes} />
        </>
      )}
      <AnalysisCard
        aiConsent={me.aiConsent}
        giveUpMessage="잠시 뒤 다시 볼 수 있어요"
        renderWrongAnswers={(answerIds) => <WrongAnswers answerIds={answerIds} />}
      />
      <Card title="예상 점수">
        {fallback}
        {progress && (
          <div>
            <p className="font-bold">아직 계산할 수 없어요</p>
            <p className="text-small text-muted">{progress.estimatedScore.missing.map((part) => scoreParts[part] ?? part).join(', ')} 문제가 더 필요해요</p>
          </div>
        )}
      </Card>
    </div>
  )
}

function CauseCounts({ causes }: { causes: Progress['causes'] }) {
  if (causes.reduce((sum, { count }) => sum + count, 0) < MIN_CAUSES) return null
  return (
    <Card title="틀린 원인">
      <ul className="grid grid-cols-2 gap-2 text-small">
        {causes.map(({ cause, count }) => (
          <li key={cause} className="flex justify-between gap-2 rounded-lg bg-background px-3 py-2">
            {causeLabels[cause]} <span className="font-bold text-primary-hover tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
