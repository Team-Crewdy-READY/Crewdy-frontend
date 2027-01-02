import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { isInstalled, isIos, openInstallPrompt, useCanInstall } from './install'

/** 홈 화면에 설치하는 방법 (FR-APP-001). 이미 설치한 앱이거나 설치할 수 없는 브라우저면 보이지 않는다 */
export function InstallCard() {
  const canInstall = useCanInstall()
  if (isInstalled() || (!canInstall && !isIos())) return null
  return (
    <Card title="홈 화면에 설치">
      <p className="text-small">{canInstall ? '아이콘을 눌러 바로 열 수 있어요.' : '브라우저의 공유 버튼을 누르고 [홈 화면에 추가]를 골라 주세요.'}</p>
      {canInstall && <Button onClick={() => void openInstallPrompt()}>설치하기</Button>}
    </Card>
  )
}
