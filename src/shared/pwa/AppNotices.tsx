import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/shared/ui/Button'
import { hasNewVersion } from './version'

function listenOnline(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

/** 어느 화면에서나 위에 보이는 알림. 풀던 화면을 막지 않고, 저절로 새로고침하지 않는다 (Crewdy-docs#184) */
export function AppNotices() {
  const isOnline = useSyncExternalStore(listenOnline, () => navigator.onLine)
  const [isOld, setIsOld] = useState(false)
  const [isPostponed, setIsPostponed] = useState(false)

  // 열어 둔 앱으로 돌아올 때 새 버전이 나왔는지 본다
  useEffect(() => {
    async function check() {
      if (document.visibilityState !== 'visible' || !(await hasNewVersion())) return
      setIsOld(true)
      setIsPostponed(false)
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  const showsUpdate = isOnline && isOld && !isPostponed
  return (
    <output className="sticky top-0 z-10 block break-keep">
      {!isOnline && <span className="block bg-notice-bg px-4 py-3 text-center text-small text-notice">인터넷이 끊겼어요. 연결되기 전에는 답이 저장되지 않아요.</span>}
      {showsUpdate && (
        <span className="flex flex-wrap items-center justify-center gap-2 bg-selected px-4 py-2 text-small">
          <span>새 버전이 나왔어요. 풀던 문제를 마치고 바꿔도 돼요.</span>
          <Button onClick={() => location.reload()}>지금 바꾸기</Button>
          <Button variant="secondary" onClick={() => setIsPostponed(true)}>
            나중에
          </Button>
        </span>
      )}
    </output>
  )
}
