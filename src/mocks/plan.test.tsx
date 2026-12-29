import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { usePlan, useSubmitAnswer } from '@/features/learning/queries'
import { installMockServer } from './server'

test('답을 내면 이번 주 계획의 푼 수도 바뀐다', async () => {
  installMockServer(0)
  const client = new QueryClient()
  const { result } = renderHook(() => ({ plan: usePlan(), submit: useSubmitAnswer() }), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  })
  await waitFor(() => expect(result.current.plan.data?.countedThisWeek).toBe(0))
  await act(() => result.current.submit.mutateAsync({ itemId: 1001, choice: 'DONT_KNOW', elapsedMs: 9_000 }))
  await waitFor(() => expect(result.current.plan.data?.countedThisWeek).toBe(1))
})
