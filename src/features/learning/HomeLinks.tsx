import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Icon } from '@/shared/ui/Icon'
import { LoadingState } from '@/shared/ui/LoadingState'
import { useTodayLessons, useTodayReviews, useTodayStudy, useTodayWords } from './queries'

const card = 'rounded-xl border border-line bg-white'
const box = `flex min-h-touch items-center justify-between gap-4 px-4 py-3 ${card}`

interface RowProps<T> {
  /** 조사까지 넣는다. 예: "어휘를" */
  name: string
  query: { data?: T; isPending: boolean; isError: boolean; refetch: () => unknown }
  children: (data: T) => ReactNode
}

/** 한 줄이 안 와도 다른 줄은 그대로 쓴다. 이미 받은 것이 있으면 다시 부르다 실패해도 둔다 (API명세서 1-6) */
function Row<T>({ name, query, children }: RowProps<T>) {
  if (query.isPending) {
    return (
      <div className={card}>
        <LoadingState />
      </div>
    )
  }
  if (query.data === undefined && query.isError) {
    return (
      <div className={card}>
        <ErrorState message={`${name} 불러오지 못했어요`} onRetry={() => query.refetch()} />
      </div>
    )
  }
  return query.data === undefined ? null : children(query.data)
}

const buttonLink = (to: string, content: ReactNode) => (
  <Link
    to={to}
    className="flex min-h-touch items-center justify-center gap-2 rounded-lg border border-primary bg-white px-4 text-small font-bold text-primary hover:bg-selected"
  >
    {content} <span aria-hidden="true">&gt;</span>
  </Link>
)

const rowLink = (to: string, content: ReactNode) => (
  <Link to={to} className={`${box} hover:bg-selected`}>
    <span className="font-bold">{content}</span>
    <span className="text-primary">
      <Icon name="arrow" />
    </span>
  </Link>
)

/** 나머지 할 일. 할 것이 없는 줄은 숨긴다 (화면설계 3-2). 오늘 결과에서는 버튼 모양이고 개념 자료가 없다 (3-4) */
export function HomeLinks({ look = 'row' }: { look?: 'row' | 'button' }) {
  const isRow = look === 'row'
  const link = isRow ? rowLink : buttonLink
  const study = useTodayStudy()
  const reviews = useTodayReviews(study.isSuccess)
  const words = useTodayWords(study.isSuccess)
  return (
    <section aria-label="나머지 할 일" className={`flex flex-col ${isRow ? 'gap-4' : 'gap-2'}`}>
      {/* 복습과 어휘는 오늘 세트를 연 다음에 부른다. 세트가 안 오면 전에 받은 줄만 보인다 */}
      {(reviews.data || !study.isError) && (
        <Row name="오늘 복습을" query={reviews}>
          {({ items, restCount }) =>
            items.length + restCount > 0 &&
            link(
              '/reviews',
              <>
                {items.length > 0 ? `오늘 복습 ${items.length}문제` : '오늘 복습 완료'}
                {isRow && restCount > 0 && <span className="block text-small text-muted">나머지 {restCount}개는 다음에 나와요</span>}
              </>,
            )
          }
        </Row>
      )}
      {(words.data || !study.isError) && (
        <Row name="어휘를" query={words}>
          {({ items }) => {
            const left = items.filter(({ result }) => !result).length
            return items.length > 0 && link('/words', left > 0 ? `어휘 뜻 고르기 ${left}개` : '오늘 어휘 완료')
          }}
        </Row>
      )}
      {isRow && <LessonRow />}
    </section>
  )
}

function LessonRow() {
  const lessons = useTodayLessons()
  return (
    <Row name="개념 자료를" query={lessons}>
      {/* M0에는 여는 화면이 없어 누를 수 없다 */}
      {({ items }) => items.length > 0 && <p className={`${box} font-bold`}>개념 자료 · {items.map(({ title }) => title).join(', ')}</p>}
    </Row>
  )
}
