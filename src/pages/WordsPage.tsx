import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useDropDraft, useResumedQuestion } from '@/features/learning/draft'
import { useSubmitWord, useTodayStudy, useTodayWords, useWords } from '@/features/learning/queries'
import { useSolvingSet } from '@/features/learning/solvingSet'
import { WordExample } from '@/features/learning/WordExample'
import { WordQuiz } from '@/features/learning/WordQuiz'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { SolvingFrame } from '@/shared/ui/SolvingFrame'

const card = 'rounded-2xl border border-line bg-white'

export function WordsPage() {
  const navigate = useNavigate()
  const study = useTodayStudy()
  const test = useTodayWords(study.isSuccess)
  const words = useWords()
  const submitWord = useSubmitWord()
  const [screen, setScreen] = useState<'cards' | 'quiz' | 'result'>('cards')
  const [cardIndex, setCardIndex] = useState(0)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (screen !== 'quiz') titleRef.current?.focus()
  }, [screen])

  // 새날의 단어는 오늘 세트를 연 다음에 부른다 (API명세서 7-2)
  const reload = async () => ((await study.refetch()).isError ? { data: test.data } : test.refetch())
  const { date, items = [], item, isLast, stopped, isClosed, open, reopen, submit, next } = useSolvingSet(test.data, reload)

  // 풀던 중에 로그인이 끝났으면 단어가 온 뒤 이어서 연다
  const resumed = useResumedQuestion()
  const [resuming, setResuming] = useState(resumed?.startsWith('word-') ?? false)
  const [notFound, setNotFound] = useState(false)
  if (resuming && test.data) {
    const found = items.find(({ itemId, result }) => !result && `word-${itemId}` === resumed)
    setResuming(false)
    if (found) {
      open(found.itemId)
      setScreen('quiz')
    } else setNotFound(true)
  }
  useDropDraft(notFound)

  const done = items.filter(({ result }) => result).length

  // 풀던 세트를 놓고 지금 서버의 세트로 돌아간다
  const leave = (to: 'cards' | 'result') => {
    open(null)
    setScreen(to)
  }
  const showToday = async () => {
    await reopen()
    setScreen('cards')
  }
  const goNext = () => {
    if (!next()) leave('result')
  }
  if (screen === 'quiz' && stopped === 'SET_CLOSED') {
    return <EmptyState message="날짜가 바뀌었어요" action={<Button pending={study.isFetching || test.isFetching} onClick={showToday}>오늘의 단어 열기</Button>} />
  }
  if (screen === 'quiz' && stopped === 'QUESTION_HIDDEN') {
    return <EmptyState message="빠진 단어예요" action={<Button onClick={goNext}>다음 단어</Button>} />
  }
  if (screen === 'quiz' && date && item) {
    return (
      <SolvingFrame label="어휘" title="뜻 고르기" progress={{ done, total: items.length }} onExit={() => leave('cards')}>
        <WordQuiz
          key={item.itemId}
          word={item}
          questionKey={`word-${item.itemId}`}
          date={date}
          last={isLast}
          onSubmit={(choice, elapsedMs) => submit(item.itemId, () => submitWord.mutateAsync({ itemId: item.itemId, choice, elapsedMs }))}
          onNext={goNext}
        />
      </SolvingFrame>
    )
  }

  const home = <Button onClick={() => navigate('/')}>홈으로</Button>
  if (screen === 'result') {
    const missed = items.flatMap(({ itemId, word, result }) => (result && !result.correct ? [{ itemId, word, meaning: result.meaning }] : []))
    return (
      <div className="flex flex-col gap-4">
        <h1 ref={titleRef} tabIndex={-1} className="text-title outline-none">
          어휘 결과
        </h1>
        <section aria-labelledby="correct-words" className={`${card} flex flex-col gap-2 p-4`}>
          <h2 id="correct-words" className="flex items-center gap-2 font-bold text-primary">
            <Icon name="check" /> 맞힌 수
          </h2>
          <p>
            <strong className="text-title tabular-nums">{done - missed.length}</strong> / {items.length}개
          </p>
        </section>
        <section aria-labelledby="missed-words" className={`${card} flex flex-col gap-3 p-4`}>
          <h2 id="missed-words" className="font-bold">
            틀린 단어
          </h2>
          {missed.length > 0 ? (
            <ul className="divide-y divide-line">
              {missed.map(({ itemId, word, meaning }) => (
                <li key={itemId} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
                  <strong lang="en" className="min-w-0 wrap-break-word">
                    {word}
                  </strong>
                  <span className="min-w-0 wrap-break-word text-muted">{meaning}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted">틀린 단어가 없어요.</p>
          )}
        </section>
        {home}
      </div>
    )
  }

  // shortcut: 첫 쪽의 20개만 본다. 단어가 20개를 넘는 M1에서 fetchNextPage를 붙인다
  const cards = words.data?.pages[0]?.items ?? []
  const word = cards[cardIndex]

  function content() {
    const failed = [study, test, words].find(({ data, isError }) => !data && isError)
    if (failed) {
      return (
        <div className={`${card} px-4`}>
          <ErrorState message="단어 목록을 읽는 중 문제가 생겼어요." onRetry={() => failed.refetch()} />
        </div>
      )
    }
    if (isClosed && !study.isFetching && !test.isFetching) {
      return (
        <div className={`${card} px-4`}>
          <ErrorState message="단어 목록을 읽는 중 문제가 생겼어요." onRetry={reload} />
        </div>
      )
    }
    if (!test.data || !words.data || isClosed) {
      return (
        <div className={card}>
          <LoadingState />
        </div>
      )
    }
    if (!word || items.length === 0) return <EmptyState message="오늘 풀 단어가 없어요" action={home} />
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
        <Button
          className="w-full py-4"
          onClick={() => {
            open(null)
            setScreen(done === items.length ? 'result' : 'quiz')
          }}
        >
          {done === items.length ? '어휘 결과 보기' : done > 0 ? '이어 풀기' : `뜻 고르기 ${items.length}개 시작`} <Icon name="arrow" />
        </Button>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 ref={titleRef} tabIndex={-1} className="text-title outline-none">
          어휘
        </h1>
        {items.length > 0 && word && (
          <Badge>
            {cardIndex + 1} / {cards.length}
          </Badge>
        )}
      </div>
      {content()}
    </div>
  )
}
