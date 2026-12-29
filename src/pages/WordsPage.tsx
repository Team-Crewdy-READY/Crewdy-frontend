import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWords } from '@/features/learning/queries'
import { WordExample } from '@/features/learning/WordExample'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'

const card = 'rounded-2xl border border-line bg-white'

export function WordsPage() {
  const navigate = useNavigate()
  const words = useWords()
  const [cardIndex, setCardIndex] = useState(0)

  // shortcut: 첫 쪽의 20개만 본다. 단어가 20개를 넘는 M1에서 fetchNextPage를 붙인다
  const cards = words.data?.pages[0]?.items ?? []
  const word = cards[cardIndex]

  function content() {
    if (words.isPending) {
      return (
        <div className={card}>
          <LoadingState />
        </div>
      )
    }
    if (!words.data) {
      return (
        <div className={`${card} px-4`}>
          <ErrorState message="단어 목록을 읽는 중 문제가 생겼어요." onRetry={() => words.refetch()} />
        </div>
      )
    }
    if (!word) return <EmptyState message="오늘 풀 단어가 없어요" action={<Button onClick={() => navigate('/')}>홈으로</Button>} />
    return (
      <>
        <section aria-live="polite" aria-label="단어 카드" className={`${card} flex flex-col gap-4 p-4`}>
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-small font-bold text-primary">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-selected">
                <Icon name="book" />
              </span>
              단어 카드
            </p>
            <h2 lang="en" className="text-title wrap-break-word">
              {word.word}
            </h2>
            <p className="font-bold">{word.meaning}</p>
          </div>
          <WordExample word={word} />
        </section>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={cardIndex === 0} onClick={() => setCardIndex(cardIndex - 1)}>
            <span className="rotate-180">
              <Icon name="arrow" />
            </span>
            이전
          </Button>
          <Button variant="secondary" disabled={cardIndex === cards.length - 1} onClick={() => setCardIndex(cardIndex + 1)}>
            다음 <Icon name="arrow" />
          </Button>
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-title">어휘</h1>
        {word && (
          <span className="rounded-full bg-selected px-3 py-1 text-small font-bold text-primary tabular-nums">
            {cardIndex + 1} / {cards.length}
          </span>
        )}
      </div>
      {content()}
    </div>
  )
}
