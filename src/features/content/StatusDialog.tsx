import { useId, useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { hiddenReasonLabels } from './labels'
import { useChangeQuestionStatus } from './queries'
import type { HiddenReasonCode, QuestionDetail, QuestionStatus } from './types'

const reasonCodes = Object.keys(hiddenReasonLabels) as HiddenReasonCode[]
const MAX_REASON_LENGTH = 200
/** 번호의 끝자리를 읽는 소리에 받침이 있으면 "을"이다 */
const withParticle = (code: string) => `${code}${/[013678]$/.test(code) ? '을' : '를'}`

interface StatusDialogProps {
  question: Pick<QuestionDetail, 'questionId' | 'code'>
  /** 바꾸려는 상태. 저장한 뒤 문제가 새로 와도 창이 닫힐 때까지 그대로다 */
  target: QuestionStatus
  open: boolean
  /** 취소하면 알릴 말이 없다 */
  onClose: (notice?: string) => void
}

/** 이유를 받고 숨기거나 다시 공개한다 (화면설계 3-8) */
export function StatusDialog({ question: { questionId, code }, target, open, onClose }: StatusDialogProps) {
  const [reasonCode, setReasonCode] = useState<HiddenReasonCode | null>(null)
  const [reason, setReason] = useState('')
  const change = useChangeQuestionStatus()
  const name = useId()
  const hiding = target === 'HIDDEN'
  const action = hiding ? '숨기기' : '다시 공개'
  const text = reason.trim()

  async function submit() {
    if (!text || (hiding && !reasonCode)) return
    try {
      // 거른 목록에서 문제가 빠지면 이 창도 사라진다. 그래도 결과를 알리도록 기다렸다가 부른다
      await change.mutateAsync({
        questionId,
        change: hiding ? { status: 'HIDDEN', reasonCode: reasonCode!, reason: text } : { status: 'PUBLISHED', reason: text },
      })
      onClose(hiding ? '숨겼어요' : '다시 공개했어요')
    } catch (error) {
      // 문제는 useChangeQuestionStatus가 다시 불러온다
      if (error instanceof ApiError && error.status === 409) onClose('다른 사람이 먼저 바꿨어요')
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title={hiding ? `${withParticle(code)} 숨길까요?` : `${withParticle(code)} 다시 공개할까요?`}
      confirmLabel={change.isPending ? (hiding ? '숨기는 중' : '공개하는 중') : change.isError ? '다시 시도' : action}
      pending={change.isPending}
      confirmDisabled={!text || (hiding && !reasonCode)}
      onConfirm={submit}
      onCancel={() => onClose()}
    >
      <div className="flex flex-col gap-4">
        <p>
          {hiding
            ? '새 학습과 복습에 나오지 않아요. 이미 푼 사람의 기록은 남고 채점에서만 빠져요.'
            : '문제를 다시 공개하면 새 학습과 복습에 나올 수 있어요.'}
        </p>
        {hiding && (
          <fieldset disabled={change.isPending} className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
            <legend className="pb-2 text-small font-bold">왜 숨기나요? (꼭 고르기)</legend>
            {reasonCodes.map((value) => (
              <label key={value} className="flex min-h-touch items-center gap-2 text-small">
                <input type="radio" name={name} checked={reasonCode === value} onChange={() => setReasonCode(value)} className="accent-primary" />
                {hiddenReasonLabels[value]}
              </label>
            ))}
          </fieldset>
        )}
        <label className="grid gap-2 text-small font-bold">
          자세한 이유 (꼭 쓰기, {MAX_REASON_LENGTH}자)
          <textarea
            rows={3}
            maxLength={MAX_REASON_LENGTH}
            value={reason}
            disabled={change.isPending}
            onChange={(event) => setReason(event.currentTarget.value)}
            className="min-h-touch w-full resize-y rounded-lg border border-field-line bg-white p-3 text-body"
          />
          <span className="font-medium text-muted tabular-nums">
            {reason.length} / {MAX_REASON_LENGTH}자
          </span>
        </label>
        {change.isError && (
          <p role="alert" className="text-small text-wrong">
            상태를 바꾸지 못했어요. 입력한 이유는 그대로 있어요.
          </p>
        )}
      </div>
    </ConfirmDialog>
  )
}
