import { useIsMutating } from '@tanstack/react-query'
import { Button } from '@/shared/ui/Button'
import { useLogout } from './queries'

/** 실패하면 그대로 두고 알린다. 로그아웃된 것처럼 보이지 않게 한다 */
export function LogoutButton() {
  const logout = useLogout()
  // 저장하는 중에 로그아웃하면 늦게 온 응답이 앞사람의 정보를 되살린다
  const saving = useIsMutating() > 0
  return (
    <div className="flex flex-col gap-2">
      {logout.isError && (
        <p role="alert" className="text-small text-wrong">
          로그아웃하지 못했어요
        </p>
      )}
      <Button variant="secondary" pending={logout.isPending} disabled={saving} onClick={() => logout.mutate()}>
        {logout.isError ? '다시 시도' : '로그아웃'}
      </Button>
    </div>
  )
}
