import { useEffect, useId, useRef, useState } from 'react'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'

/** 이유의 종류는 API명세서 5장 "문제 오류 알리기" */
const reasons = ['정답이 틀림', '해설이나 해석이 틀림', '오타', '그 밖']

/** M0은 저장하지 않고 "접수됐어요"만 보인다. M1에서 POST /api/answers/{answerId}/report를 부른다. */
export function ReportProblem() {
  const [step, setStep] = useState<'closed' | 'open' | 'done'>('closed')
  const [reason, setReason] = useState<string | null>(null)
  const name = useId()
  const doneRef = useRef<HTMLOutputElement>(null)

  // 누른 버튼이 사라지므로 초점을 결과로 옮긴다
  useEffect(() => {
    if (step === 'done') doneRef.current?.focus()
  }, [step])

  if (step === 'done') {
    return (
      <output ref={doneRef} tabIndex={-1} className="py-3 text-center text-small outline-none">
        접수됐어요
      </output>
    )
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setReason(null)
          setStep('open')
        }}
        className="min-h-touch cursor-pointer text-small text-muted underline"
      >
        문제 오류 알리기
      </button>
      <ConfirmDialog
        open={step === 'open'}
        title="문제 오류 알리기"
        confirmLabel="알리기"
        confirmDisabled={!reason}
        onConfirm={() => setStep('done')}
        onCancel={() => setStep('closed')}
      >
        <fieldset className="flex flex-col">
          <legend className="pb-2 text-small font-bold">무엇이 잘못됐나요?</legend>
          {reasons.map((value) => (
            <label key={value} className="flex min-h-touch cursor-pointer items-center gap-2">
              <input type="radio" name={name} checked={reason === value} onChange={() => setReason(value)} className="accent-primary" />
              {value}
            </label>
          ))}
        </fieldset>
      </ConfirmDialog>
    </>
  )
}
