import { useState } from 'react'
import { Button } from '@/shared/ui/Button'

/** 이유의 종류는 API명세서 5장 "문제 오류 알리기" */
const reasons = ['정답이 틀림', '해설이나 해석이 틀림', '오타', '그 밖']

/** M0은 저장하지 않고 "접수됐어요"만 보인다. M1에서 POST /api/answers/{answerId}/report를 부른다. */
export function ReportProblem() {
  const [step, setStep] = useState<'closed' | 'open' | 'done'>('closed')
  if (step === 'done') return <output className="py-3 text-center text-small">접수됐어요</output>
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={step === 'open'}
        onClick={() => setStep(step === 'open' ? 'closed' : 'open')}
        className="min-h-touch cursor-pointer text-small text-muted underline"
      >
        문제 오류 알리기
      </button>
      {step === 'open' && (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="pb-2 text-small">무엇이 잘못됐나요?</legend>
          {reasons.map((reason) => (
            <Button key={reason} variant="secondary" onClick={() => setStep('done')}>
              {reason}
            </Button>
          ))}
        </fieldset>
      )}
    </div>
  )
}
