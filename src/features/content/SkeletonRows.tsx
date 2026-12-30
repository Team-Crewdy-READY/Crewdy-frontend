/** 표를 불러오는 동안의 줄 모양 자리 표시 (화면설계 3-8) */
export function SkeletonRows({ columns, className }: { columns: number; className?: string }) {
  return Array.from({ length: 6 }, (_, row) => (
    <tr key={row} aria-hidden="true" className={className}>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} aria-label="불러오는 중" className="px-3 py-2">
          <span className="block h-4 w-full rounded-full bg-disabled" />
        </td>
      ))}
    </tr>
  ))
}
