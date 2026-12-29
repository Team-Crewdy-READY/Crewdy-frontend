import { useRef, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { useQuestions } from './queries'
import { QuestionPanel } from './QuestionPanel'
import { SkeletonRows } from './SkeletonRows'
import type { QuestionFilter, QuestionSummary } from './types'

const TYPES = ['품사', '문장 구조', '시제', '준동사', '전치사', '접속사', '문맥 어휘', '관용 표현']
const filters = [
  { key: 'part', label: '파트', options: [{ value: '5', label: 'Part 5' }] },
  { key: 'type', label: '유형', options: TYPES.map((value) => ({ value, label: value })) },
  { key: 'status', label: '상태', options: [{ value: 'PUBLISHED', label: '공개' }, { value: 'HIDDEN', label: '숨김' }] },
] as const
const columns = [
  { label: '번호', width: 'w-1/6' },
  { label: '유형', width: 'w-1/8' },
  { label: '난이도', width: 'w-1/8 whitespace-nowrap' },
  { label: '문장', width: '' },
  { label: '상태', width: 'w-1/8' },
  { label: '문제 오류', width: 'w-1/8' },
]
const cell = 'px-3 py-2 wrap-break-word'

interface QuestionTableProps {
  filter: QuestionFilter
  onChange: (filter: QuestionFilter) => void
}

export function QuestionTable({ filter, onChange }: QuestionTableProps) {
  const questions = useQuestions(filter)
  const [selected, setSelected] = useState<QuestionSummary | null>(null)
  const [notice, setNotice] = useState('')
  const opener = useRef<HTMLButtonElement>(null)
  const firstFilter = useRef<HTMLSelectElement>(null)
  const page = filter.page ?? 0
  const rows = questions.data?.items ?? []

  function closePanel() {
    setSelected(null)
    if (opener.current?.isConnected) opener.current.focus()
    else firstFilter.current?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <output className={notice ? 'rounded-lg bg-selected p-3 text-small font-bold text-primary' : 'sr-only'}>{notice}</output>
      <div className={selected ? 'grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap gap-4 rounded-xl border border-line bg-white p-4">
            {filters.map(({ key, label, options }) => (
              <label key={key} className="grid gap-2 text-small font-bold">
                {label}
                <select
                  ref={key === 'part' ? firstFilter : undefined}
                  value={filter[key] ?? ''}
                  onChange={({ currentTarget: { value } }) =>
                    onChange({ ...filter, page: 0, [key]: value === '' ? undefined : key === 'part' ? Number(value) : value })
                  }
                  className="min-h-touch rounded-lg border border-field-line bg-white px-3 text-small text-text"
                >
                  <option value="">전체</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-white">
            {questions.isPending && <output className="sr-only">불러오는 중</output>}
            <table aria-label="문제 목록" aria-busy={questions.isPending} className="w-full min-w-[35rem] table-fixed text-left text-small">
              <thead className="border-b border-line bg-background text-muted">
                <tr>
                  {columns.map(({ label, width }) => (
                    <th key={label} scope="col" className={`${cell} ${width} font-bold`}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {questions.isPending && <SkeletonRows columns={columns.length} />}
                {!questions.isPending && rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="px-4">
                      {questions.data ? (
                        <EmptyState
                          message="조건에 맞는 문제가 없어요"
                          action={
                            <Button variant="secondary" onClick={() => onChange({})}>
                              조건 지우기
                            </Button>
                          }
                        />
                      ) : (
                        <ErrorState onRetry={() => questions.refetch()} />
                      )}
                    </td>
                  </tr>
                )}
                {rows.map((item) => (
                  <QuestionRow
                    key={item.questionId}
                    item={item}
                    active={selected?.questionId === item.questionId}
                    onOpen={(button) => {
                      opener.current = button
                      setSelected(item)
                      setNotice('')
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 0 && (
            <fieldset className="flex min-w-0 items-center justify-end gap-3">
              <legend className="sr-only">문제 목록 페이지</legend>
              <Button variant="secondary" disabled={page === 0} onClick={() => onChange({ ...filter, page: page - 1 })}>
                이전
              </Button>
              <output className="text-small font-bold tabular-nums">{page + 1}쪽</output>
              <Button
                variant="secondary"
                disabled={!questions.data?.hasNext || questions.isPlaceholderData}
                onClick={() => onChange({ ...filter, page: page + 1 })}
              >
                다음
              </Button>
            </fieldset>
          )}
        </div>
        {selected && <QuestionPanel key={selected.questionId} question={selected} onClose={closePanel} onNotice={setNotice} />}
      </div>
    </div>
  )
}

function QuestionRow({ item, active, onOpen }: { item: QuestionSummary; active: boolean; onOpen: (button: HTMLButtonElement) => void }) {
  const published = item.status === 'PUBLISHED'
  return (
    <tr className={`relative hover:bg-background ${active ? 'bg-selected' : ''}`}>
      <th scope="row" className={cell}>
        <button
          type="button"
          aria-expanded={active}
          aria-controls={active ? 'question-detail' : undefined}
          onClick={(event) => onOpen(event.currentTarget)}
          className="min-h-touch cursor-pointer font-bold whitespace-nowrap text-primary tabular-nums underline after:absolute after:inset-0 after:content-['']"
        >
          {item.code}
        </button>
      </th>
      <td className={cell}>{item.type}</td>
      <td className={`${cell} tabular-nums`}>{item.level}</td>
      <td className={cell}>
        <span title={item.sentence} lang="en" className="block truncate">
          {item.sentence}
        </span>
      </td>
      <td className={cell}>
        <span
          className={`inline-block rounded-full px-2 py-1 font-bold whitespace-nowrap ${published ? 'bg-correct-bg text-correct' : 'bg-disabled text-disabled-text'}`}
        >
          {published ? '공개' : '숨김'}
        </span>
      </td>
      <td className={`${cell} text-muted tabular-nums`}>{item.openReportCount > 0 ? `${item.openReportCount}건` : '-'}</td>
    </tr>
  )
}
