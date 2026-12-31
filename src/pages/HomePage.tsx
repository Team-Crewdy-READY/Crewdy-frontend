import { Navigate, useNavigate } from 'react-router'
import { GoalSummary } from '@/features/account/GoalSummary'
import { useMe } from '@/features/account/queries'
import type { Goal } from '@/features/account/types'
import { ClosingNotice } from '@/features/learning/ClosingNotice'
import { HomeLinks } from '@/features/learning/HomeLinks'
import { madeCount } from '@/features/learning/homeState'
import { PlanCard } from '@/features/learning/PlanCard'
import { useProgress, useTodayStudy } from '@/features/learning/queries'
import { ReasonCard } from '@/features/learning/ReasonCard'
import { TodayCard } from '@/features/learning/TodayCard'
import { Button } from '@/shared/ui/Button'

export function HomePage() {
  const me = useMe().data
  if (!me) return null
  // 목표를 한 번도 저장하지 않았다. 오늘 세트를 만들기 전에 먼저 보낸다
  if (me.goal === null) return <Navigate to="/goal" replace />
  return <Home name={me.name} goal={me.goal} today={me.today} />
}

function Home({ name, goal, today }: { name: string; goal: Goal; today: string }) {
  const navigate = useNavigate()
  const set = useTodayStudy().data
  const studyDates = useProgress().data?.studyDates
  const count = set ? madeCount(set) : 0
  return (
    <div className="flex flex-col gap-4 break-keep">
      <h1 className="sr-only">홈</h1>
      <ClosingNotice />
      <div className="flex items-start justify-between gap-4">
        <p className="min-w-0 text-title wrap-anywhere">
          {name}님, {count > 0 ? `오늘은 ${count}문제예요` : '안녕하세요'}
        </p>
        <Button variant="secondary" className="shrink-0" onClick={() => navigate('/me')}>
          내 정보
        </Button>
      </div>
      <GoalSummary goal={goal} today={today} onEdit={() => navigate('/goal')} />
      <TodayCard />
      <PlanCard studyDates={studyDates} />
      <ReasonCard />
      <HomeLinks />
    </div>
  )
}
