import { type ReactNode, useId } from 'react'
import { Icon } from '@/shared/ui/Icon'
import type { AnswerResult, Choice, ChoiceKey, StudyItem } from './types'

interface ChoiceListProps {
  choices: StudyItem['choices']
  selected: Choice | null
  onSelect: (choice: Choice) => void
  disabled: boolean
  /** 채점한 뒤에만 있다 */
  result: Pick<AnswerResult, 'choice' | 'answer'> | null
  /** 어휘에는 "모르겠어요"가 없다 */
  dontKnow?: boolean
}

const row = 'flex min-h-choice items-center gap-3 rounded-lg border px-3 py-2'
const pickable =
  'cursor-pointer has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary'

export function ChoiceList({ choices, selected, onSelect, disabled, result, dontKnow = true }: ChoiceListProps) {
  const name = useId()
  const entries = (['A', 'B', 'C', 'D'] as const).flatMap((key) => (choices[key] === undefined ? [] : [[key, choices[key]] as const]))

  if (result) {
    return (
      <ul aria-label="채점한 보기" className="flex flex-col gap-2">
        {entries.map(([key, text]) => {
          const isAnswer = key === result.answer
          const isPicked = key === result.choice
          const color = isAnswer ? 'border-correct bg-correct-bg text-correct' : isPicked ? 'border-wrong bg-wrong-bg text-wrong' : 'border-line text-muted'
          return (
            <li key={key} className={`${row} ${color}`}>
              <KeyAndText choiceKey={key} text={text}>
                {(isAnswer || isPicked) && (
                  <span className="flex shrink-0 items-center gap-1 text-small font-bold">
                    <Icon name={isAnswer ? 'check' : 'cross'} />
                    {[isPicked && '내가 고른 답', isAnswer && '정답'].filter(Boolean).join(' · ')}
                  </span>
                )}
              </KeyAndText>
            </li>
          )
        })}
        {result.choice === 'DONT_KNOW' && (
          <li className={`${row} justify-center border-wrong bg-wrong-bg text-small font-bold text-wrong`}>
            <Icon name="help" /> 모르겠어요 · 내가 고른 답
          </li>
        )}
      </ul>
    )
  }

  const radio = (value: Choice) => (
    <input type="radio" name={name} value={value} checked={selected === value} disabled={disabled} onChange={() => onSelect(value)} className="sr-only" />
  )
  const picked = (
    <span className="flex shrink-0 items-center gap-1 text-small font-bold">
      <Icon name="check" /> 선택
    </span>
  )
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">보기</legend>
      {entries.map(([key, text]) => (
        <label key={key} className={`${row} ${pickable} ${selected === key ? 'border-primary bg-selected text-primary' : 'border-line hover:border-primary'}`}>
          {radio(key)}
          <KeyAndText choiceKey={key} text={text}>
            {selected === key && picked}
          </KeyAndText>
        </label>
      ))}
      {dontKnow && (
        <label className={`${row} ${pickable} justify-center border-primary text-small font-bold text-primary ${selected === 'DONT_KNOW' ? 'bg-selected' : 'hover:bg-selected'}`}>
          {radio('DONT_KNOW')}
          <Icon name="help" /> 모르겠어요
          {selected === 'DONT_KNOW' && picked}
        </label>
      )}
    </fieldset>
  )
}

/** 표시(children)가 글과 한 줄에 들어가지 않으면 글을 좁히지 않고 아래 줄로 내린다 */
function KeyAndText({ choiceKey, text, children }: { choiceKey: ChoiceKey; text: string; children?: ReactNode }) {
  return (
    <>
      <span className="rounded-lg border bg-white px-2 py-1 text-small font-bold">{choiceKey}</span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="max-w-full min-w-0 flex-auto wrap-break-word">{text}</span>
        {children}
      </span>
    </>
  )
}
