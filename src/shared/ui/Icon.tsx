/** Figma "문제 채점 앱"의 아이콘 그대로다. 늘 글자와 함께 쓴다. */
const paths = {
  book: 'M12 7v13M3 5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2V5Z',
  help: 'M12 17h.01M9 9a3 3 0 1 1 4.2 2.75c-.8.35-1.2.75-1.2 1.75M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  check: 'm5 12 4 4L19 6',
  cross: 'm6 6 12 12M18 6 6 18',
  note: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8',
  reset: 'M3 11a9 9 0 1 1 2.5 7M3 5v6h6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" width="16" height="16" className="shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
