import { useEffect, useRef, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { hiddenReasonLabels } from './labels'
import { useQuestion } from './queries'
import { StatusDialog } from './StatusDialog'
import type { QuestionDetail, QuestionStatus, QuestionSummary } from './types'

const letters = ['A', 'B', 'C', 'D'] as const
const permissionLabels = { ALLOWED: '허용', UNCHECKED: '확인 전', STOPPED: '중지' }

interface QuestionPanelProps {
  question: Pick<QuestionSummary, 'questionId' | 'code'>
  onClose: () => void
  /** 숨기거나 다시 공개한 결과를 목록 위에 알린다. 비우면 지운다 */
  onNotice: (notice: string) => void
}

/** 목록 오른쪽에 여는 문제 하나 (화면설계 3-8) */
export function QuestionPanel({ question: { questionId, code }, onClose, onNotice }: QuestionPanelProps) {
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
        <>
          <Detail question={question.data} />
          <StatusActions question={question.data} onNotice={onNotice} />
        </>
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

function StatusActions({ question, onNotice }: { question: QuestionDetail; onNotice: (notice: string) => void }) {
  const [open, setOpen] = useState(false)
  // 여는 횟수를 key로 써서 다시 열면 이유를 비운다
  const [dialog, setDialog] = useState<{ target: QuestionStatus; count: number }>({ target: 'HIDDEN', count: 0 })
  const published = question.status === 'PUBLISHED'
  return (
    <div className="flex justify-end border-t border-line pt-3">
      {published || question.permissionStatus === 'ALLOWED' ? (
        <Button
          variant={published ? 'secondary' : 'primary'}
          onClick={() => {
            onNotice('')
            setDialog({ target: published ? 'HIDDEN' : 'PUBLISHED', count: dialog.count + 1 })
            setOpen(true)
          }}
        >
          {published ? '숨기기' : '다시 공개'}
        </Button>
      ) : (
        <p className="text-small text-muted">사용 허락을 확인해야 다시 공개할 수 있어요</p>
      )}
      <StatusDialog
        key={dialog.count}
        question={question}
        target={dialog.target}
        open={open}
        onClose={(notice = '') => {
          setOpen(false)
          onNotice(notice)
        }}
      />
    </div>
  )
}
