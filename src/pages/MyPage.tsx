import { useNavigate } from 'react-router'
import { AiConsentCard } from '@/features/account/AiConsentCard'
import { LogoutButton } from '@/features/account/LogoutButton'
import { useMe } from '@/features/account/queries'
import { useAnalysis } from '@/features/ai/queries'
import { InstallCard } from '@/shared/pwa/InstallCard'
import { Button } from '@/shared/ui/Button'

/** 비밀번호 변경, 목표, 탈퇴는 #178에서 더한다 (화면설계 3-11) */
export function MyPage() {
  const navigate = useNavigate()
  const me = useMe().data
  const analysis = useAnalysis(false).data
  if (!me) return null
  return (
    <div className="flex flex-col gap-6 break-keep">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-title">내 정보</h1>
        <Button variant="secondary" onClick={() => navigate('/')}>
          뒤로 가기
        </Button>
      </div>
      <p className="wrap-anywhere">{me.name}</p>
      <AiConsentCard aiConsent={me.aiConsent} hasAiAnalysis={analysis?.status === 'READY'} />
      <InstallCard />
      <LogoutButton />
      <p className="text-small text-muted">문의할 곳은 준비하고 있어요.</p>
    </div>
  )
}
