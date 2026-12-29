/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role -- 휴대폰에서 표를 카드로 바꾸면 display가 달라져 표의 역할이 사라지는 브라우저가 있다 */
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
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
/** 768px보다 좁으면 줄마다 카드로 보인다 (화면설계 3-8) */
const card = 'max-md:rounded-xl max-md:border max-md:border-line'

/** 이보다 좁으면 고른 문제를 누른 줄 바로 아래에 편다 */
const wideQuery = '(min-width: 1024px)'
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(wideQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const isWide = () => window.matchMedia(wideQuery).matches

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
  const noticeRef = useRef<HTMLOutputElement>(null)
  const wide = useSyncExternalStore(subscribeWide, isWide)
  const page = filter.page ?? 0
  const rows = questions.data?.items ?? []

  // 숨긴 줄이 거른 목록에서 빠지면 초점이 있던 버튼도 사라진다. 알림으로 옮긴다
  useEffect(() => {
    if (notice && document.activeElement === document.body) noticeRef.current?.focus({ preventScroll: true })
  }, [notice, questions.data])

  function closePanel() {
    setSelected(null)
    if (opener.current?.isConnected) opener.current.focus()
    else firstFilter.current?.focus()
  }

  const panel = selected && <QuestionPanel key={selected.questionId} question={selected} onClose={closePanel} onNotice={setNotice} />

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <output
        ref={noticeRef}
        tabIndex={-1}
        className={notice ? 'sticky top-0 z-10 rounded-lg bg-selected p-3 text-small font-bold text-primary' : 'sr-only'}
      >
        {notice}
      </output>
      <div className={selected && wide ? 'grid min-w-0 items-start gap-4 grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}>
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
          <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-white max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
            {questions.isPending && <output className="sr-only">불러오는 중</output>}
            <table
              role="table"
              aria-label="문제 목록"
              aria-busy={questions.isPending}
              className="w-full table-fixed text-left text-small max-md:block md:min-w-[35rem]"
            >
              <thead role="rowgroup" className="border-b border-line bg-background text-muted max-md:sr-only">
                <tr role="row">
                  {columns.map(({ label, width }) => (
                    <th key={label} role="columnheader" scope="col" className={`${cell} ${width} font-bold`}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-line max-md:grid max-md:gap-3 md:divide-y">
                {questions.isPending && <SkeletonRows columns={columns.length} className={`${card} max-md:grid max-md:grid-cols-3 max-md:bg-white`} />}
                {!questions.isPending && rows.length === 0 && (
                  <tr role="row" className={`${card} max-md:block max-md:bg-white`}>
                    <td role="cell" colSpan={columns.length} className="px-4 max-md:block">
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
                {rows.map((item) => {
                  const active = selected?.questionId === item.questionId
                  return (
                    <Fragment key={item.questionId}>
                      <QuestionRow
                        item={item}
                        active={active}
                        onOpen={(button) => {
                          opener.current = button
                          setNotice('')
                          if (active) closePanel()
                          else setSelected(item)
                        }}
                      />
                      {active && !wide && (
                        <tr role="row" className="max-md:block">
                          <td role="cell" colSpan={columns.length} className="min-w-0 max-md:block md:p-3">
                            {panel}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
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
        {wide && panel}
      </div>
    </div>
  )
}

function QuestionRow({ item, active, onOpen }: { item: QuestionSummary; active: boolean; onOpen: (button: HTMLButtonElement) => void }) {
  const published = item.status === 'PUBLISHED'
  return (
    <tr
      role="row"
      className={`relative hover:bg-background max-md:grid max-md:grid-cols-3 max-md:items-center max-md:p-3 ${card} ${active ? 'bg-selected' : 'max-md:bg-white'}`}
    >
      <th role="rowheader" scope="row" className={`${cell} max-md:col-span-2 max-md:col-start-1 max-md:row-start-1 max-md:p-0`}>
        <button
          type="button"
          aria-expanded={active}
          aria-controls={active ? 'question-detail' : undefined}
          onClick={(event) => onOpen(event.currentTarget)}
          className="min-h-touch cursor-pointer font-bold whitespace-nowrap text-primary tabular-nums underline after:absolute after:inset-0 after:content-[''] max-md:min-w-touch"
        >
          {item.code}
        </button>
      </th>
      <td role="cell" className={`${cell} max-md:col-start-1 max-md:row-start-2 max-md:px-0`}>
        {item.type}
      </td>
      <td role="cell" className={`${cell} tabular-nums max-md:col-start-2 max-md:row-start-2 max-md:px-0`}>
        <span aria-hidden="true" className="md:hidden">
          난이도{' '}
        </span>
        {item.level}
      </td>
      <td role="cell" className={`${cell} min-w-0 max-md:col-span-3 max-md:col-start-1 max-md:row-start-3 max-md:px-0`}>
        <span title={item.sentence} lang="en" className="block truncate">
          {item.sentence}
        </span>
      </td>
      <td role="cell" className={`${cell} max-md:col-start-3 max-md:row-start-1 max-md:justify-self-end max-md:p-0`}>
        <span
          className={`inline-block rounded-full px-2 py-1 font-bold whitespace-nowrap ${published ? 'bg-correct-bg text-correct' : 'bg-disabled text-disabled-text'}`}
        >
          {published ? '공개' : '숨김'}
        </span>
      </td>
      <td role="cell" className={`${cell} text-muted tabular-nums max-md:col-start-3 max-md:row-start-2 max-md:px-0`}>
        <span aria-hidden="true" className="md:hidden">
          문제 오류{' '}
        </span>
        {item.openReportCount > 0 ? `${item.openReportCount}건` : '-'}
      </td>
    </tr>
  )
}
