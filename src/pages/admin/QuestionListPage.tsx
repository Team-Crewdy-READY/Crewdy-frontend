import { useState } from 'react'
import { QuestionTable } from '@/features/content/QuestionTable'
import type { QuestionFilter } from '@/features/content/types'

export function QuestionListPage() {
  const [filter, setFilter] = useState<QuestionFilter>({})
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-title">문제 목록</h1>
      <QuestionTable filter={filter} onChange={setFilter} />
    </div>
  )
}
