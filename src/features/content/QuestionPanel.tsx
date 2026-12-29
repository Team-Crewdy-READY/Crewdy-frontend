import { useEffect, useRef } from 'react'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { useQuestion } from './queries'
import type { HiddenReasonCode, QuestionDetail, QuestionSummary } from './types'

const letters = ['A', 'B', 'C', 'D'] as const
const permissionLabels = { ALLOWED: '허용', UNCHECKED: '확인 전', STOPPED: '중지' }
const hiddenReasonLabels: Record<HiddenReasonCode, string> = {
  WRONG_ANSWER: '정답이 틀림',
  WRONG_CONTENT: '그 밖의 내용이 틀림',
  RIGHTS: '권리 확인',
  OTHER: '다른 이유',
}

interface QuestionPanelProps {
  question: Pick<QuestionSummary, 'questionId' | 'code'>
  onClose: () => void
}

/** 목록 오른쪽에 여는 문제 하나 (화면설계 3-8) */
export function QuestionPanel({ question: { questionId, code }, onClose }: QuestionPanelProps) {
  const question = useQuestion(questionId)
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => titleRef.current?.focus(), [])

  return (
    <section
      id="question-detail"
      aria-labelledby="question-detail-title"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="question-detail-title" ref={titleRef} tabIndex={-1} className="text-title tabular-nums">
          {code}
        </h2>
        <Button variant="secondary" onClick={onClose}>
          <Icon name="cross" /> 닫기
        </Button>
      </div>
      {question.data ? (
        <Detail question={question.data} />
      ) : question.isError ? (
        <ErrorState onRetry={() => question.refetch()} />
      ) : (
        <LoadingState />
      )}
    </section>
  )
}

function Detail({ question }: { question: QuestionDetail }) {
  const published = question.status === 'PUBLISHED'
  return (
    <>
      <div className="flex flex-col gap-2 text-small">
        <p className="font-bold">
          Part {question.part} · {question.type} · 난이도 {question.level} ·{' '}
          <span className={published ? 'text-correct' : 'text-disabled-text'}>{published ? '공개' : '숨김'}</span>
        </p>
        <p className="text-muted">
          제공처: {question.provider} · 허락 상태: {permissionLabels[question.permissionStatus]}
        </p>
        <p className="text-muted">
          푼 사람 {question.solvedCount}명 · 접수된 문제 오류 {question.openReportCount}건
        </p>
      </div>
      {question.hidden && (
        <div className="flex flex-col gap-2 rounded-lg border border-line bg-background p-3 text-small">
          <p>
            <strong>숨긴 날</strong> · <time dateTime={question.hidden.at}>{question.hidden.at.slice(0, 10)}</time>
          </p>
          <p className="wrap-break-word">
            <strong>숨긴 이유</strong> · {hiddenReasonLabels[question.hidden.reasonCode]} — {question.hidden.reason}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <p lang="en" className="font-bold wrap-break-word">
          {question.sentence}
        </p>
        <ul aria-label="보기" className="flex flex-col gap-2">
          {letters.map((letter) => {
            const isAnswer = letter === question.answer
            return (
              <li
                key={letter}
                className={`flex items-start gap-2 rounded-lg border p-2 text-small ${isAnswer ? 'border-correct bg-correct-bg text-correct' : 'border-line'}`}
              >
                <span className="font-bold">{letter}</span>
                <div className="min-w-0 flex-1 wrap-break-word">
                  <p lang="en">{question.choices[letter]}</p>
                  {question.choiceReasons[letter] && <p className="text-muted">{question.choiceReasons[letter]}</p>}
                </div>
                {isAnswer && (
                  <span className="flex shrink-0 items-center gap-1 font-bold">
                    <Icon name="check" /> 정답
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-2 text-small">
        <p>
          <strong>해설:</strong> {question.explanation}
        </p>
        {question.translation && (
          <p>
            <strong>해석:</strong> {question.translation}
          </p>
        )}
      </div>
    </>
  )
}
