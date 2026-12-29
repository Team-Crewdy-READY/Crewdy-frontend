import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GoalForm } from '@/features/account/GoalForm'
import { useMe, useSaveGoal } from '@/features/account/queries'
import { planKey } from '@/features/ai/queries'
import { WeekPlan } from '@/features/ai/WeekPlan'
import { todayStudyKey } from '@/features/learning/queries'
import type { StudySet } from '@/features/learning/types'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'

/** 저장하면 화면이 바뀌므로 화면 읽기 프로그램이 새 제목부터 읽게 한다. */
const focusOnShow = (heading: HTMLHeadingElement | null) => heading?.focus()

export function GoalPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const me = useMe().data
  const save = useSaveGoal()
  const skip = useSaveGoal()
  // 저장하면 goal이 바뀌므로 화면을 연 때의 값으로 정한다
  const [isFirst] = useState(me?.goal === null)
  // 세트를 열지 않고 만들었는지만 알려 주는 API가 없어, 앱에서 이미 연 세트로 본다
  const [openedDate] = useState(() => queryClient.getQueryData<StudySet>(todayStudyKey)?.date)
  if (!me) return null

  const goHome = () => navigate('/')
  // 전의 계획이 잠깐 보이지 않게 지우고 새로 부른다
  const dropOldPlan = () => queryClient.removeQueries({ queryKey: planKey })
  const skipGoal = () => {
    save.reset()
    skip.mutate({}, { onSuccess: () => { dropOldPlan(); goHome() } })
  }

  if (save.isSuccess) {
    return (
      <div className="flex flex-col gap-4">
        <h1 ref={focusOnShow} tabIndex={-1} className="text-title">
          이번 주 계획
        </h1>
        <WeekPlan />
        <Button onClick={goHome}>홈으로 가기</Button>
      </div>
    )
  }

  const note = isFirst ? '첫날은 20문제부터 시작해요.' : openedDate === me.today ? '하루 문제 수는 내일부터 바뀌어요.' : undefined
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-title">목표 설정</h1>
        {isFirst ? (
          <Button variant="secondary" pending={skip.isPending} disabled={save.isPending} onClick={skipGoal}>
            건너뛰기
          </Button>
        ) : (
          <Button variant="secondary" onClick={goHome}>
            뒤로 가기
          </Button>
        )}
      </div>
      {skip.isError && <ErrorState message="건너뛰지 못했어요" onRetry={skipGoal} />}
      <GoalForm
        goal={me.goal}
        today={me.today}
        dailyCountNote={note}
        pending={save.isPending || skip.isPending}
        error={save.error}
        onSave={(changes) => {
          skip.reset()
          save.mutate(changes, { onSuccess: dropOldPlan })
        }}
      />
    </div>
  )
}
