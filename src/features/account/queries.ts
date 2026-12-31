import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMe, saveGoal } from './api'

export const meKey = ['me'] as const

export const useMe = () => useQuery({ queryKey: meKey, queryFn: getMe })

/** 지금 로그인한 사람을 서버에 다시 묻는다 */
export function useCheckLogin() {
  const queryClient = useQueryClient()
  return () => queryClient.fetchQuery({ queryKey: meKey, queryFn: getMe })
}

export function useSaveGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveGoal,
    // 응답이 GET /api/me와 같다
    onSuccess: (me) => queryClient.setQueryData(meKey, me),
  })
}
