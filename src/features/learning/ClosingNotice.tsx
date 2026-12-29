import { useEffect, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { useTodayStudy } from './queries'

const MINUTE_MS = 60_000
const DAY_MS = 86_400_000
const KST_OFFSET_MS = 9 * 60 * MINUTE_MS
const NOTICE_MINUTES = 15
const CLOSED_KEY = 'closing-notice-closed'

// shortcut: 기기 시계로 잰다. 23:45를 무엇으로 잴지는 M1 전에 정한다 (화면설계 3-2 ❓)
const kstNow = () => Date.now() + KST_OFFSET_MS

/** 자정까지 남은 분. 올림이라 23:45:00은 15, 23:59:30은 1이다 */
const minutesLeft = () => Math.ceil((DAY_MS - (kstNow() % DAY_MS)) / MINUTE_MS)
const messageOf = (minutes: number) => `${minutes}분 뒤 오늘 기록이 종료돼요`

/** 홈과 문제 풀이의 맨 위에 둔다. 23:45부터 자정까지 보인다. 풀 문제가 없거나 그날 한 번 닫았으면 보이지 않는다 (D-054, D-061) */
export function ClosingNotice() {
  // 알림 때문에 세트가 만들어지지 않게, 화면이 불러온 세트만 본다
  const { data } = useTodayStudy(false)
  const [minutes, setMinutes] = useState(minutesLeft)
  const [closedDay, setClosedDay] = useState(() => sessionStorage.getItem(CLOSED_KEY))

  useEffect(() => {
    const timer = setInterval(() => setMinutes(minutesLeft()), 1000)
    return () => clearInterval(timer)
  }, [])

  const unsolved = data?.items.some((item) => !item.excluded && !item.result) ?? false
  if (!data || !unsolved || minutes > NOTICE_MINUTES || closedDay === data.date) return null

  function close(date: string) {
    sessionStorage.setItem(CLOSED_KEY, date)
    setClosedDay(date)
  }
  return <NoticeBar minutes={minutes} onClose={() => close(data.date)} />
}

function NoticeBar({ minutes, onClose }: { minutes: number; onClose: () => void }) {
  // 남은 시간은 1분마다 바뀌지만 화면 읽기 프로그램에는 처음 한 번만 알린다
  const [firstMessage] = useState(() => messageOf(minutes))
  return (
    <div className="sticky top-0 z-10 mb-4 flex items-center justify-between gap-4 rounded-xl bg-notice-bg px-4 py-2 text-notice">
      <output className="sr-only">{firstMessage}</output>
      <p aria-hidden="true" className="text-small font-bold">
        {messageOf(minutes)}
      </p>
      <Button variant="secondary" className="shrink-0" aria-label="종료 알림 닫기" onClick={onClose}>
        닫기
      </Button>
    </div>
  )
}
