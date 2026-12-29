import { useEffect, useRef } from 'react'

/** 서버가 준 날짜(YYYY-MM-DD)를 그대로 읽는다. 기기의 시간대로 바꾸지 않는다. */
export const toMonthDay = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`

/** 연 뒤부터 잰 시간(ms)을 준다. 화면을 벗어나면 멈춘다 (D03) */
export function useElapsedMs() {
  // shownAt은 화면이 보이기 시작한 때이고, 숨은 동안에는 null이다
  const watch = useRef<{ total: number; shownAt: number | null }>({ total: 0, shownAt: null })
  useEffect(() => {
    const time = watch.current
    function track() {
      if (!document.hidden) time.shownAt ??= performance.now()
      else if (time.shownAt !== null) {
        time.total += performance.now() - time.shownAt
        time.shownAt = null
      }
    }
    track()
    document.addEventListener('visibilitychange', track)
    return () => document.removeEventListener('visibilitychange', track)
  }, [])
  return () => {
    const { total, shownAt } = watch.current
    return Math.round(total + (shownAt === null ? 0 : performance.now() - shownAt))
  }
}
