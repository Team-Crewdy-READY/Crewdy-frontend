import { ErrorState } from '@/shared/ui/ErrorState'
import { useQuestionStock } from './queries'
import { SkeletonRows } from './SkeletonRows'

const columns = ['유형', '난이도', '공개한 문제', '안 푼 문제 (적게 남은 5명 평균)']
const cell = 'px-3 py-2 wrap-break-word max-md:px-2'
const widths = ['w-1/4 md:w-1/6', 'w-1/6', 'w-1/5 md:w-1/6', '']

/** 유형과 난이도마다 안 푼 문제 수. 모자란다고 볼 기준이 없어 색이나 경고를 쓰지 않는다 (화면설계 3-8) */
export function StockTable({ onSelectType }: { onSelectType: (type: string) => void }) {
  const stock = useQuestionStock()
  const items = stock.data?.items ?? []
  // 학습한 사람이 5명보다 적으면 서버가 평균을 주지 않는다 (D-025)
  const tooFewLearners = items.some((item) => item.lowUnsolvedAverage === null)
  const rows = items.toSorted((a, b) => (a.lowUnsolvedAverage ?? 0) - (b.lowUnsolvedAverage ?? 0))

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {stock.data && (
        <div className="flex flex-col gap-2">
          <p className="font-bold">최근 7일에 학습한 사람 {stock.data.activeLearnerCount}명</p>
          {tooFewLearners && <p className="text-small text-muted">학습한 사람이 적어 아직 보이지 않아요</p>}
        </div>
      )}
      <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
        {stock.isPending && <output className="sr-only">불러오는 중</output>}
        <table aria-label="안 푼 문제 수" aria-busy={stock.isPending} className="w-full table-fixed text-left text-small">
          <thead className="border-b border-line bg-background text-muted">
            <tr>
              {columns.map((label, index) => (
                <th key={label} scope="col" className={`${cell} ${widths[index]} font-bold`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {stock.isPending && <SkeletonRows columns={columns.length} />}
            {!stock.data && stock.isError && (
              <tr>
                <td colSpan={columns.length}>
                  <ErrorState onRetry={() => stock.refetch()} />
                </td>
              </tr>
            )}
            {rows.map(({ part, type, level, publishedCount, lowUnsolvedAverage }) => (
              <tr key={`${part}-${type}-${level}`} className="relative hover:bg-background">
                <th scope="row" className={cell}>
                  <button
                    type="button"
                    aria-label={`${type} 난이도 ${level} 문제 보기`}
                    onClick={() => onSelectType(type)}
                    className="min-h-touch cursor-pointer text-left font-bold underline after:absolute after:inset-0 after:content-[''] max-md:min-w-touch"
                  >
                    {type}
                  </button>
                </th>
                <td className={`${cell} tabular-nums`}>{level}</td>
                <td className={`${cell} tabular-nums`}>{publishedCount}</td>
                <td className={`${cell} tabular-nums`}>
                  {lowUnsolvedAverage ?? '—'}
                  {publishedCount === 0 && <span className="ml-2 max-md:ml-0 max-md:block">공개한 문제 없음</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
