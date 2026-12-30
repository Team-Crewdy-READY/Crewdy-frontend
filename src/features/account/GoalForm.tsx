import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Input } from '@/shared/ui/Input'
import type { Goal } from './types'

interface GoalFormProps {
  /** 한 번도 저장하지 않았으면 null */
  goal: Goal | null
  /** 서버가 준 오늘 날짜 */
  today: string
  /** 하루 문제 수 아래의 안내 */
  dailyCountNote?: string
  pending: boolean
  error: Error | null
  onSave: (changes: Partial<Goal>) => void
}

const dailyCounts = [
  { value: '', label: '추천대로 (20문제)' },
  { value: '10', label: '10문제' },
  { value: '20', label: '20문제' },
  { value: '30', label: '30문제' },
]

const SCORE_ERROR = '10점부터 990점까지 5점 단위로 넣어 주세요.'
const DATE_ERROR = '오늘이나 그 뒤의 날짜를 골라 주세요.'
const isScore = (score: number) => score >= 10 && score <= 990 && score % 5 === 0

export function GoalForm({ goal, today, dailyCountNote, pending, error, onSave }: GoalFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [invalid, setInvalid] = useState<Record<string, string | undefined>>({})
  const serverFields = error instanceof ApiError ? error.fields : []
  const errorOf = (name: string) => invalid[name] ?? serverFields.find((field) => field.name === name)?.message

  /** 칸을 떠날 때 이유를 보이고, 맞게 고치면 바로 지운다 */
  function checkScore(text: string, leaving: boolean) {
    const value = text.trim()
    const wrong = value !== '' && Number(value) !== goal?.targetScore && !isScore(Number(value))
    if (wrong ? leaving : invalid.targetScore) setInvalid({ ...invalid, targetScore: wrong ? SCORE_ERROR : undefined })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const scoreText = String(data.get('targetScore')).trim()
    const targetScore = scoreText === '' ? null : Number(scoreText)
    const examDate = String(data.get('examDate')) || null
    const dailyCount = (Number(data.get('dailyCount')) || null) as Goal['dailyCount']

    const changes: Partial<Goal> = {}
    const errors: Record<string, string> = {}
    // 바꾼 칸만 보내고 바꾼 칸만 본다. 이미 지난 시험일이 남아 있어도 다른 칸을 고칠 수 있다.
    if (targetScore !== (goal?.targetScore ?? null)) {
      changes.targetScore = targetScore
      if (targetScore !== null && !isScore(targetScore)) errors.targetScore = SCORE_ERROR
    }
    if (examDate !== (goal?.examDate ?? null)) {
      changes.examDate = examDate
      if (examDate !== null && examDate < today) errors.examDate = DATE_ERROR
    }
    // 날짜를 덜 넣으면 빈 값으로 온다. 비운 것으로 저장하지 않는다.
    if (form.querySelector<HTMLInputElement>('[name=examDate]')?.validity.badInput) errors.examDate = DATE_ERROR
    if (dailyCount !== (goal?.dailyCount ?? null)) changes.dailyCount = dailyCount

    setInvalid(errors)
    if (Object.keys(errors).length === 0) onSave(changes)
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-6">
      <Input
        name="targetScore"
        label="목표 점수 (선택) · 10~990점, 5점 단위"
        inputMode="numeric"
        autoComplete="off"
        defaultValue={goal?.targetScore ?? ''}
        error={errorOf('targetScore')}
        reserveError
        onBlur={(event) => checkScore(event.currentTarget.value, true)}
        onChange={(event) => checkScore(event.currentTarget.value, false)}
      />
      <Input name="examDate" label="시험일 (선택)" type="date" min={today} defaultValue={goal?.examDate ?? ''} error={errorOf('examDate')} />
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-1 text-small">하루 문제 수</legend>
        {dailyCounts.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-touch cursor-pointer items-center gap-3 rounded-lg border border-field-line bg-white px-3 has-checked:border-primary has-checked:bg-selected"
          >
            <input type="radio" name="dailyCount" value={value} defaultChecked={value === String(goal?.dailyCount ?? '')} className="accent-primary" />
            {label}
          </label>
        ))}
        {errorOf('dailyCount') && <p className="text-small text-wrong">{errorOf('dailyCount')}</p>}
        {dailyCountNote && <p className="text-small text-muted">{dailyCountNote}</p>}
      </fieldset>
      {error && serverFields.length === 0 ? (
        <ErrorState message="저장하지 못했어요. 넣은 값은 그대로 있어요." onRetry={() => formRef.current?.requestSubmit()} />
      ) : (
        <Button type="submit" pending={pending}>
          {pending ? '저장하는 중' : '저장하기'}
        </Button>
      )}
    </form>
  )
}
