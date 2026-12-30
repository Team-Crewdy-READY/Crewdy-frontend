import type { WordCard } from './types'

/** 단어의 예문과 예문 뜻. 예문이 없으면 그리지 않는다 (화면설계 3-6) */
export function WordExample({ word }: { word: Pick<WordCard, 'example' | 'exampleMeaning'> }) {
  if (!word.example) return null
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <p className="text-small font-bold text-muted">예문</p>
      <p lang="en" className="wrap-break-word">
        {word.example}
      </p>
      {word.exampleMeaning && <p className="text-small wrap-break-word text-muted">{word.exampleMeaning}</p>}
    </div>
  )
}
