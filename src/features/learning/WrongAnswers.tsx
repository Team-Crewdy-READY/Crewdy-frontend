import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { useTodayStudy } from './queries'
import type { AnswerResult, StudyItem } from './types'

/** 오늘 틀린 문제와 해설. 보기만 하고 기록은 남지 않는다. answerIds가 있으면 그 답만 보인다. */
// shortcut: 오늘 세트에서만 찾는다. 지난 세트의 답은 GET /api/answers/{answerId}가 생기는 M1에 잇는다
export function WrongAnswers({ answerIds }: { answerIds?: number[] }) {
  const { data, isPending, refetch } = useTodayStudy()
  if (isPending) return <LoadingState />
  if (!data) return <ErrorState onRetry={() => refetch()} />
  const wrong = data.items.flatMap((item) =>
    item.result && !item.result.correct && !item.excluded && (!answerIds || answerIds.some((id) => id === item.result?.answerId)) ? [{ item, result: item.result }] : [],
  )
  return (
    <ul className="flex flex-col gap-3">
      {wrong.map(({ item, result }) => (
        <li key={item.itemId} className="flex flex-col gap-2 rounded-lg border border-line bg-background p-3 text-small wrap-break-word">
          <p lang="en" className="font-bold">{item.sentence}</p>
          <p>
            <span className="text-wrong">고른 답 {answerText(item, result.choice)}</span> · <span className="text-correct">정답 {answerText(item, result.answer)}</span>
          </p>
          <p className="text-muted">{result.explanation}</p>
        </li>
      ))}
    </ul>
  )
}

const answerText = ({ choices }: StudyItem, choice: AnswerResult['choice']) => (choice === 'DONT_KNOW' ? '모르겠어요' : `${choice}. ${choices[choice]}`)
