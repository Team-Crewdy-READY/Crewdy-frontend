import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useMe } from '@/features/account/queries'
import { AnalysisCard } from '@/features/ai/AnalysisCard'
import { topCauseText } from '@/features/learning/causes'
import { FirstResult } from '@/features/learning/FirstResult'
import { HomeLinks } from '@/features/learning/HomeLinks'
import { todayState } from '@/features/learning/homeState'
import { useProgress, useTodayStudy } from '@/features/learning/queries'
import type { StudySet } from '@/features/learning/types'
import { WrongAnswers } from '@/features/learning/WrongAnswers'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

export function StudyResultPage() {
  const study = useTodayStudy()
  if (study.isPending) return <LoadingState />
  if (!study.data) return <ErrorState message="오늘 결과를 불러오지 못했어요" onRetry={() => study.refetch()} />
  if (todayState(study.data).kind === 'done') return <Result set={study.data} />
  // 마지막 답을 낸 직후에는 전에 불러온 세트일 수 있어 새로 온 뒤에 정한다
  return study.isFetching ? <LoadingState /> : <Navigate to="/" replace />
}

function Result({ set }: { set: StudySet }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const me = useMe().data
  const progress = useProgress()
  const graded = set.items.filter(({ excluded }) => !excluded)
  const wrong = graded.filter(({ result }) => !result?.correct)
  const correct = graded.length - wrong.length
  const excluded = set.items.length - graded.length
  const minutes = Math.floor(set.items.reduce((sum, { result }) => sum + (result?.elapsedMs ?? 0), 0) / 60_000)
  const cause = topCauseText(wrong.flatMap(({ result }) => result?.cause ?? []))
  return (
    <div className="flex flex-col gap-3 break-keep">
      <div className="flex flex-col gap-1 pb-2">
        <h1 className="text-title">오늘의 학습 완료</h1>
        <p className="font-bold text-primary-hover">
          {graded.length}문제 중 {correct}개 맞혔어요
        </p>
        <p className="text-small text-muted">
          맞힘 {correct} · 틀림 {wrong.length}
          {excluded > 0 && ` · 채점 제외 ${excluded}`} · 문제 푼 시간 {minutes}분
        </p>
      </div>
      {progress.data ? (
        <FirstResult progress={progress.data} />
      ) : (
        <Card title="첫 결과">{progress.isError ? <ErrorState onRetry={() => progress.refetch()} /> : <LoadingState />}</Card>
      )}
      <AnalysisCard
        aiConsent={me?.aiConsent ?? true}
        expectedDate={me?.today}
        giveUpMessage="나중에 내 학습 현황에서 볼 수 있어요"
        renderWrongAnswers={(answerIds) => <WrongAnswers answerIds={answerIds} />}
      />
      {cause && (
        <Card title="틀린 원인">
          <p className="text-small text-muted">{cause}</p>
        </Card>
      )}
      <div className="flex min-h-touch items-center justify-between gap-2">
        <p className="font-bold">{wrong.length > 0 ? `틀린 문제 ${wrong.length}개` : '틀린 문제가 없어요'}</p>
        {wrong.length > 0 && (
          <Button variant="secondary" aria-expanded={open} aria-controls="wrong-answers" onClick={() => setOpen(!open)}>
            {open ? '접기' : '다시 보기'}
          </Button>
        )}
      </div>
      <div id="wrong-answers" hidden={!open}>
        {open && <WrongAnswers />}
      </div>
      <div className="flex flex-col gap-2">
        <Button onClick={() => navigate('/progress')}>내 학습 현황 보기</Button>
        <HomeLinks look="button" />
      </div>
    </div>
  )
}
