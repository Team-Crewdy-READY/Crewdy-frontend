import { Card } from '@/shared/ui/Card'
import { Icon } from '@/shared/ui/Icon'
import type { Progress } from './types'

const DAY_MS = 86_400_000
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일']

const minutes = (seconds: number) => Math.floor(seconds / 60)

/** today는 서버가 준 오늘 날짜. 한 주는 월요일에 시작한다 */
export function StudyTimeCard({ progress, today }: { progress: Progress; today: string }) {
  const todayMs = Date.parse(today)
  const monday = todayMs - ((new Date(todayMs).getUTCDay() + 6) % 7) * DAY_MS
  return (
    <Card title="학습 시간과 학습한 날">
      <p className="text-small text-muted">
        오늘 {minutes(progress.studySecondsToday)}분 · 이번 주 {minutes(progress.studySecondsThisWeek)}분
      </p>
      <ul className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((day, index) => {
          const studied = progress.studyDates.includes(new Date(monday + index * DAY_MS).toISOString().slice(0, 10))
          return (
            <li
              key={day}
              className={`flex flex-col items-center gap-1 rounded-lg py-2 text-small ${studied ? 'bg-selected font-bold text-primary-hover' : 'bg-background text-muted'}`}
            >
              {day}
              <span className="sr-only">{studied ? '학습함' : '학습하지 않음'}</span>
              {studied ? <Icon name="check" /> : <span aria-hidden="true">·</span>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
