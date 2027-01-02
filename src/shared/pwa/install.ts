import { useSyncExternalStore } from 'react'

/** 크롬과 삼성 인터넷이 설치할 수 있을 때 보내는 이벤트. 표준 타입에 없다 */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let installPrompt: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPrompt(event: InstallPromptEvent | null) {
  installPrompt = event
  listeners.forEach((listener) => listener())
}

/** 이벤트는 앱을 연 직후 한 번만 온다. 내 정보를 열기 전에 받아 두려고 main.tsx가 부른다 */
export function listenForInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    setPrompt(event as InstallPromptEvent)
  })
  window.addEventListener('appinstalled', () => setPrompt(null))
}

/** 설치 창을 연다. 한 이벤트로 한 번만 열 수 있다 */
export async function openInstallPrompt() {
  const event = installPrompt
  setPrompt(null)
  await event?.prompt()
}

export const useCanInstall = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => installPrompt !== null,
  )

/** 홈 화면의 아이콘으로 열었다 */
export const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)

/** 아이패드의 사파리는 자기를 맥이라고 한다 */
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
