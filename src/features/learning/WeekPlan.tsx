import { LoadingState } from '@/shared/ui/LoadingState'
import { usePlan } from './queries'

/** 목표를 저장한 뒤의 이번 주 계획 (화면설계 3-1) */
export function WeekPlan() {
  const plan = usePlan()
  if (plan.isPending) return <LoadingState />
  // 목표는 이미 저장됐다. 계획은 홈에서 다시 부른다
  if (plan.isError) return <p role="alert">목표는 저장했지만 계획을 불러오지 못했어요. 홈에서 다시 볼 수 있어요.</p>

  const { dailyCount, wordCount, targetThisWeek, focusTypes } = plan.data
  return (
    <ul className="flex flex-col gap-2 rounded-xl border border-line bg-white p-4">
      <li>
        하루 {dailyCount}문제 · 하루 단어 {wordCount}개
      </li>
      <li className="font-bold">이번 주 목표 {targetThisWeek}문제</li>
      <li>집중할 유형: {focusTypes.map(({ type }) => type).join(', ') || '여러 유형 고르게'}</li>
    </ul>
  )
}
