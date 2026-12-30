/** 불러오는 동안의 자리 표시 (화면설계 4장) */
export function LoadingState() {
  return (
    <output className="flex flex-col gap-3 p-4">
      <span className="sr-only">불러오는 중</span>
      <span className="h-8 rounded-lg bg-disabled" />
      <span className="h-touch rounded-lg bg-disabled" />
      <span className="h-touch rounded-lg bg-disabled" />
    </output>
  )
}
