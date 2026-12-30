import { useEffect, useRef, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Icon } from '@/shared/ui/Icon'
import { ChoiceList } from './ChoiceList'
import { useChoice } from './draft'
import { toMonthDay, useElapsedMs } from './solving'
import type { ChoiceKey, WordItem, WordResult } from './types'
import { WordExample } from './WordExample'

interface WordQuizProps {
  word: Pick<WordItem, 'word' | 'choices'>
  /** 고르던 답을 되살릴 때 같은 문제인지 보는 값. 예: study-31 */
  questionKey: string
  /** 이 단어를 낼 수 있는 날 (서버가 준 날짜) */
  date: string
  /** 마지막 단어면 다음이 결과다 */
  last: boolean
  onSubmit: (choice: ChoiceKey, elapsedMs: number | null) => Promise<WordResult>
  onNext: () => void
}

/** 단어 하나의 뜻을 고른다. 단어가 바뀌면 부르는 쪽이 key를 바꿔 새로 연다. */
export function WordQuiz({ word, questionKey, date, last, onSubmit, onNext }: WordQuizProps) {
  const { choice, setChoice, restored, forget } = useChoice<ChoiceKey>(questionKey, date)
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const [result, setResult] = useState<WordResult | null>(null)
  const getElapsedMs = useElapsedMs()
  const wordRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLHeadingElement>(null)

  // 화면 읽기 프로그램이 바뀐 것을 알 수 있게 초점을 옮긴다 (화면설계 3-3)
  useEffect(() => {
    wordRef.current?.focus()
  }, [])
  useEffect(() => {
    if (result) resultRef.current?.focus()
  }, [result])

  async function submit() {
    if (!choice) return
    setStatus('sending')
    try {
      setResult(await onSubmit(choice, restored ? null : getElapsedMs()))
      forget()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section aria-label="뜻 고르기" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4">
      <h2 ref={wordRef} tabIndex={-1} lang="en" className="text-title wrap-break-word outline-none">
        {word.word}
      </h2>
      <ChoiceList
        choices={word.choices}
        selected={choice}
        onSelect={(picked) => picked !== 'DONT_KNOW' && setChoice(picked)}
        disabled={status === 'sending'}
        result={result}
        dontKnow={false}
      />
      {result ? (
        <>
          <div className={`rounded-xl border p-4 ${result.correct ? 'border-correct bg-correct-bg text-correct' : 'border-wrong bg-wrong-bg text-wrong'}`}>
            <h3 ref={resultRef} tabIndex={-1} className="flex items-center gap-2 font-bold outline-none">
              <Icon name={result.correct ? 'check' : 'cross'} />
              {result.correct ? '정답이에요' : '아쉬워요'}
            </h3>
            {result.nextReviewDate && <p className="text-small">다음 복습일 {toMonthDay(result.nextReviewDate)}</p>}
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-background p-4">
            <p>
              <strong>뜻</strong> · {result.meaning}
            </p>
            <WordExample word={result} />
          </div>
          <Button onClick={onNext}>
            {last ? '결과 보기' : '다음 단어'} <Icon name="arrow" />
          </Button>
        </>
      ) : (
        <>
          {status === 'failed' && (
            <p role="alert" className="text-small text-wrong">
              답이 전해지지 않았어요. 고른 답은 그대로 있어요.
            </p>
          )}
          <Button disabled={!choice} pending={status === 'sending'} onClick={submit}>
            {status === 'failed' ? '다시 보내기' : '정답 확인'} <Icon name="arrow" />
          </Button>
        </>
      )}
    </section>
  )
}
