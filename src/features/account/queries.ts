import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { getConsent, getMe, login, logout, saveAiConsent, saveGoal } from './api'
import type { Me } from './types'

export const meKey = ['me'] as const

export const useMe = (enabled = true) => useQuery({ queryKey: meKey, queryFn: getMe, enabled })

/** 응답이 GET /api/me와 같은 요청 */
function useChangeMe<Body>(mutationFn: (body: Body) => Promise<Me>) {
  const queryClient = useQueryClient()
  const accountId = () => queryClient.getQueryData<Me>(meKey)?.accountId
  return useMutation({
    mutationFn,
    // 보낸 값에 비밀번호가 있을 수 있어 끝나면 바로 버린다
    gcTime: 0,
    onMutate: accountId,
    // 보낸 뒤에 로그아웃했거나 다른 사람이 로그인했으면 버린다. 넣으면 앞사람의 정보가 되살아난다
    onSuccess: (me, _body, sentBy) => {
      if (accountId() === sentBy) queryClient.setQueryData(meKey, me)
    },
  })
}

export const useSaveGoal = () => useChangeMe(saveGoal)

export const useLogin = () => useChangeMe(login)

export const useSaveAiConsent = () => useChangeMe(saveAiConsent)

export const useConsent = () => useQuery({ queryKey: ['consent'], queryFn: getConsent })

/** 이 기기만 로그아웃하고 로그인 화면으로 간다. 앞사람의 조회 결과와 고르던 답을 지운다 */
export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // 먼저 옮긴다. 지운 것을 열린 화면이 다시 부르지 않게 한다
      void navigate('/login', { replace: true })
      queryClient.removeQueries()
    },
  })
}
