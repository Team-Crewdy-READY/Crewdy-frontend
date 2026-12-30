import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { RouteObject } from 'react-router'
import { matchRoutes, useLocation, useNavigate } from 'react-router'
import { meKey, useCheckLogin } from '@/features/account/queries'
import type { Role } from '@/features/account/types'
import { draftKey, dropOldDraft } from '@/features/learning/draft'
import { isLoggedOut } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'

/** 로그인이 끝났을 때 보던 화면과 계정. 주소창에는 넣지 않는다 */
export interface LoginState {
  from: string
  /** 누구였는지 모르면 null */
  accountId: number | null
}

// shortcut: 운영 관리자의 화면은 M2에 정한다. 그때 이 표와 canSee에 더한다
const firstPath: Record<Role, string> = { LEARNER: '/', CONTENT_ADMIN: '/admin/questions', OPS_ADMIN: '/' }

/** 앱에 있는 화면이고 그 역할이 볼 수 있을 때만 true */
function canSee(routes: RouteObject[], path: string, role: Role) {
  const found = matchRoutes(routes, path)?.at(-1)?.route.path
  if (!found || found === '*') return false
  return found.startsWith('/admin') ? role === 'CONTENT_ADMIN' : role === 'LEARNER'
}

/** 임시 화면. #171에서 로그인 양식으로 바꾼다. 로그인한 뒤에 할 일(enter)은 그대로 쓴다 */
export function LoginPage({ routes }: { routes: RouteObject[] }) {
  const queryClient = useQueryClient()
  const checkLogin = useCheckLogin()
  const navigate = useNavigate()
  const before = useLocation().state as LoginState | null
  const [message, setMessage] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  /** 날짜가 바뀌어 답을 지웠다. 알린 뒤에 갈 주소 */
  const [nextPath, setNextPath] = useState<string | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [nextPath])

  async function enter() {
    setChecking(true)
    setMessage(null)
    try {
      const me = await checkLogin()
      if (!before || before.accountId !== me.accountId) {
        // 앞사람의 기록이 보이지 않게 모두 지운다
        queryClient.clear()
        navigate(firstPath[me.role], { replace: true })
        return
      }
      // 고르던 답만 남기고 새로 불러온다. 오래된 세트에 답을 되살리지 않는다
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== meKey[0] && queryKey[0] !== draftKey[0] })
      const path = canSee(routes, before.from, me.role) ? before.from : firstPath[me.role]
      if (dropOldDraft(queryClient, me.today)) setNextPath(path)
      else navigate(path, { replace: true })
    } catch (error) {
      setMessage(isLoggedOut(error) ? '아직 로그인되지 않았어요.' : '확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center break-keep">
      <h1 ref={titleRef} tabIndex={-1} className="text-title outline-none">
        {nextPath ? '날짜가 바뀌었어요' : '다시 로그인해 주세요'}
      </h1>
      {nextPath ? (
        <>
          <p>고르던 답은 지난 문제의 것이라 지웠어요.</p>
          <Button onClick={() => navigate(nextPath, { replace: true })}>계속하기</Button>
        </>
      ) : (
        <>
          {message && (
            <p role="alert" className="text-small text-wrong">
              {message}
            </p>
          )}
          <Button pending={checking} onClick={enter}>
            다시 시도
          </Button>
        </>
      )}
    </div>
  )
}
