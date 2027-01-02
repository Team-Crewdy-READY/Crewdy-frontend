import { useRef, useState } from 'react'
import { ApiError } from '@/shared/api/client'

interface SolvingSet<Item> {
  /** 서버가 준 날짜 */
  date: string
  items: Item[]
}

/**
 * 오늘의 학습과 어휘에서 세트를 차례로 푼다. 세트가 바뀌는 409와 자정을 여기 한 곳에서 다룬다 (API명세서 1-6).
 * latest는 지금 서버의 세트이고, 답을 내면 새로 온다.
 */
export function useSolvingSet<Item extends { itemId: number; result: object | null }>(
  latest: SolvingSet<Item> | undefined,
  reload: () => Promise<{ data?: SolvingSet<Item> }>,
) {
  // 답을 낸 사이에 자정이 지나면 다음 날의 세트가 온다. 채점을 보고 다음을 누를 때까지는 풀던 세트로 그린다
  const [held, setHeld] = useState<SolvingSet<Item> | null>(null)
  // 채점하면 "안 푼 첫 문제"가 바뀐다. 다음을 누를 때까지 풀던 문제에 머문다
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [closedDate, setClosedDate] = useState<string | null>(null)
  const [stopped, setStopped] = useState<'SET_CLOSED' | 'QUESTION_HIDDEN' | null>(null)
  // 지금 연 문제. 보내다가 나가서 다른 문제로 갔으면, 앞 문제가 숨겨졌다는 늦은 응답은 알리지 않는다
  const openedId = useRef<number | undefined>(undefined)

  // 로그인이 끝나 조회 결과를 지웠으면 들고 있던 것도 보이지 않는다
  const set = latest && (held ?? latest)
  const item = set?.items.find(({ itemId }) => itemId === currentId) ?? set?.items.find(({ result }) => !result)
  // 보내다가 나가서 같은 문제를 다시 열었으면, 늦게 온 채점이 그 문제를 푼 것으로 바꿔도 고르던 답을 두고 머문다
  if (currentId === null && item) setCurrentId(item.itemId)
  // 연 문제가 숨겨져 세트에서 빠졌으면 item은 벌써 다음 문제다. 그것을 건너뛰지 않게 연 문제의 번호로 뺀다
  const findNext = (from = set) => from?.items.find(({ itemId, result }) => !result && itemId !== (currentId ?? item?.itemId))

  /** 날짜가 바뀌어 닫힌 세트인데 새 세트를 아직 못 받았다. 이 세트를 다시 열지 않는다 */
  const isClosed = latest !== undefined && latest.date === closedDate

  function close() {
    setClosedDate(set?.date ?? null)
    setStopped('SET_CLOSED')
  }

  /** 그 문제를 연다. null이면 안 푼 첫 문제다 */
  function open(itemId: number | null) {
    openedId.current = itemId ?? latest?.items.find(({ result }) => !result)?.itemId
    setHeld(null)
    setStopped(null)
    setCurrentId(itemId)
  }

  /** 날짜가 바뀐 것을 본 뒤 새 세트를 연다. 아직 없으면 다시 부른다 */
  async function reopen() {
    if (isClosed) await reload()
    open(null)
  }

  async function submit(itemId: number, send: () => Promise<NonNullable<Item['result']>>): Promise<NonNullable<Item['result']>> {
    openedId.current = itemId
    setCurrentId(itemId)
    setHeld(set ?? null)
    let graded: NonNullable<Item['result']>
    try {
      graded = await send()
    } catch (error) {
      const code = error instanceof ApiError ? error.code : null
      // 답은 저장됐는데 응답만 끊겼다. 처음 낸 답과 채점을 보인다
      const now = code === 'ALREADY_ANSWERED' ? (await reload()).data : undefined
      const saved = now?.items.find((one) => one.itemId === itemId)?.result
      if (code === 'SET_CLOSED' || (now && now.date !== set?.date)) close()
      if (code === 'QUESTION_HIDDEN' && openedId.current === itemId) setStopped(code)
      if (!saved) throw error
      graded = saved
    }
    setHeld((now) => now && { ...now, items: now.items.map((one) => (one.itemId === itemId ? { ...one, result: graded } : one)) })
    return graded
  }

  /** 다음 문제를 연다. 남은 문제가 없으면 false */
  function next() {
    if (held && latest && held.date !== latest.date) {
      close()
      return true
    }
    const nextItem = findNext(latest)
    if (nextItem) open(nextItem.itemId)
    return nextItem !== undefined
  }

  return { date: set?.date, items: set?.items, item, isLast: !findNext(), stopped, isClosed, open, reopen, submit, next }
}
