import { Icon } from '@/shared/ui/Icon'
import type { AnswerResult } from './types'

/** 자료에 없는 해석과 오답 이유는 칸째 숨긴다 (화면설계 3-3). */
export function Explanation({ result }: { result: AnswerResult }) {
  const reasons = Object.entries(result.choiceReasons)
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-background p-4">
      <p className="text-small text-muted">유형 · {result.type}</p>
      <div>
        <h3 className="flex items-center gap-2 font-bold">
          <Icon name="note" /> 해설
        </h3>
        <p>{result.explanation}</p>
      </div>
      {result.translation && (
        <div>
          <h3 className="font-bold">해석</h3>
          <p>{result.translation}</p>
        </div>
      )}
      {reasons.length > 0 && (
        <details className="border-t border-line">
          <summary className="min-h-touch cursor-pointer py-3 text-small font-bold text-primary">왜 답이 아닐까요?</summary>
          <dl className="flex flex-col gap-2">
            {reasons.map(([key, reason]) => (
              <div key={key} className="flex gap-2">
                <dt className="font-bold">{key}</dt>
                <dd>{reason}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  )
}
