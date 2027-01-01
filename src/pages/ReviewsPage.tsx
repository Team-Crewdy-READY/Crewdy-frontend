import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useDropDraft, useResumedQuestion } from '@/features/learning/draft'
import { QuestionPlayer } from '@/features/learning/QuestionPlayer'
import { useSubmitReview, useTodayReviews, useTodayStudy } from '@/features/learning/queries'
import type { Choice, ReviewItem } from '@/features/learning/types'
import { ApiError } from '@/shared/api/client'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { SolvingFrame } from '@/shared/ui/SolvingFrame'

const keyOf = ({ reviewId, round }: ReviewItem) => `review-${reviewId}-${round}`

const card = 'rounded-2xl border border-line bg-white'

export function ReviewsPage() {
  const navigate = useNavigate()
  const study = useTodayStudy()
  const reviews = useTodayReviews(study.isSuccess)
  const submitReview = useSubmitReview()
  // 낸 문제는 목록에서 빠지므로 시작할 때의 목록을 들고 푼다
  const [solving, setSolving] = useState<{ items: ReviewItem[]; index: number; done: number; hidden?: boolean } | null>(null)
  // 오늘 하나라도 풀었다. 목록이 비었을 때 마친 것과 처음부터 없는 것을 나눈다
  const [finished, setFinished] = useState(false)
  const [listChanged, setListChanged] = useState(false)
  // [오늘 복습 다시 풀기]를 누를 때마다 는다
  const startCount = useRef(0)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // 풀던 중에 로그인이 끝났으면 목록이 온 뒤 그 문제를 다시 연다
  const resumed = useResumedQuestion()
  const [resuming, setResuming] = useState(resumed?.startsWith('review-') ?? false)
  if (resuming && reviews.data) {
    const { items } = reviews.data
    const first = items.find((one) => keyOf(one) === resumed)
    setResuming(false)
    if (first) setSolving({ items: [first, ...items.filter((one) => one !== first)], index: 0, done: 0 })
    else setListChanged(true)
  }
  useDropDraft(listChanged)

  const isSolving = solving !== null
  useEffect(() => {
    if (!isSolving) titleRef.current?.focus()
  }, [isSolving])

  async function submit({ reviewId, round }: ReviewItem, choice: Choice, elapsedMs: number | null) {
    // 보내다가 나가서 다시 시작했으면, 늦게 온 응답이 지금 푸는 문제를 바꾸지 않는다
    const sentAt = startCount.current
    try {
      const result = await submitReview.mutateAsync({ reviewId, round, choice, elapsedMs })
      setFinished(true)
      if (sentAt !== startCount.current) return result
      // 보내는 동안 나갔으면 다시 열지 않는다
      setSolving((now) => now && { ...now, done: now.index + 1 })
      return result
    } catch (error) {
      if (sentAt !== startCount.current) throw error
      // 연 뒤에 숨겨졌다. 알리고 다음 문제로 간다 (API명세서 1-6)
      if (error instanceof ApiError && error.code === 'QUESTION_HIDDEN') {
        setSolving((now) => now && { ...now, hidden: true })
        throw error
      }
      // 이미 낸 답이거나 회차가 바뀌었다. 다시 보내도 받지 않으므로 새로 받은 목록으로 돌아간다 (API명세서 4-2)
      if (error instanceof ApiError && error.status === 409) {
        setListChanged(true)
        setSolving(null)
      }
      throw error
    }
  }

  const item = solving?.items[solving.index]
  if (solving && item) {
    const { items, index, done, hidden } = solving
    const isLast = index + 1 === items.length
    if (hidden) {
      const skip = () => setSolving(isLast ? null : { items: items.filter((one) => one !== item), index, done })
      return (
        <SolvingFrame label="오답 복습" title="오늘 복습" onExit={() => setSolving(null)} progress={{ done, total: items.length }}>
          <EmptyState message="빠진 문제예요" action={<Button onClick={skip}>다음 문제</Button>} />
        </SolvingFrame>
      )
    }
    return (
      <SolvingFrame label="오답 복습" title="오늘 복습" onExit={() => setSolving(null)} progress={{ done, total: items.length }}>
        <p className="text-small text-muted">빈칸에 들어갈 가장 알맞은 표현을 선택해 주세요.</p>
        <QuestionPlayer
          key={item.reviewId}
          review
          question={item}
          questionKey={keyOf(item)}
          // 복습은 자정을 넘겨 내도 받는다 (API명세서 4-2)
          date={null}
          number={index + 1}
          onSubmit={(choice, elapsedMs) => submit(item, choice, elapsedMs)}
          onNext={() => setSolving(isLast ? null : { items, index: index + 1, done })}
        />
      </SolvingFrame>
    )
  }

  function content() {
    const failed = [study, reviews].find(({ data, isError }) => !data && isError)
    if (failed) {
      return (
        <div className={`${card} px-4`}>
          <ErrorState message="복습 목록을 읽는 중 문제가 생겼어요." onRetry={() => failed.refetch()} />
        </div>
      )
    }
    if (!study.data || !reviews.data) return <div className={card}><LoadingState /></div>

    const { items, restCount } = reviews.data
    const rest = restCount > 0 && <p className="text-small text-muted">나머지 {restCount}개는 다음에 나와요</p>
    const home = <Button onClick={() => navigate('/')}>홈으로</Button>
    if (items.length > 0) {
      return (
        <section aria-labelledby="review-today" className={`${card} flex flex-col gap-4 p-4`}>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id="review-today" className="flex items-center gap-3 font-bold">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-selected text-primary">
                  <Icon name="reset" />
                </span>
                오늘 복습
              </h2>
              <Badge>{items.length}개</Badge>
            </div>
            {rest}
          </div>
          <Button
            className="w-full py-4"
            onClick={() => {
              startCount.current += 1
              setListChanged(false)
              setSolving({ items, index: 0, done: 0 })
            }}
          >
            오늘 복습 다시 풀기 <Icon name="arrow" />
          </Button>
        </section>
      )
    }
    if (finished || restCount > 0) {
      return (
        <div className="text-center">
          <EmptyState message="오늘 복습을 마쳤어요" action={home} />
          {rest}
        </div>
      )
    }
    // M0은 오늘 푼 것으로 틀린 문제가 있는지 안다. M1에서는 GET /api/answers로 나눈다 (화면설계 3-5)
    if (study.data.items.some(({ result }) => result && !result.correct)) return <EmptyState message="오늘 복습할 문제가 없어요" action={home} />
    return <EmptyState message="틀린 문제가 생기면 여기에 모여요" action={<Button onClick={() => navigate('/study')}>오늘의 학습 시작</Button>} />
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 ref={titleRef} tabIndex={-1} className="text-title outline-none">
        오답 복습
      </h1>
      {listChanged && (
        <output className="rounded-xl bg-notice-bg p-4 text-small text-notice">이미 답을 냈거나 바뀐 문제예요. 복습 목록을 새로 불러왔어요.</output>
      )}
      {content()}
    </div>
  )
}
