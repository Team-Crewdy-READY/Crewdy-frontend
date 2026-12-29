import { useRef, useState } from 'react'
import { QuestionTable } from '@/features/content/QuestionTable'
import { StockTable } from '@/features/content/StockTable'
import type { QuestionFilter } from '@/features/content/types'
import { Button } from '@/shared/ui/Button'

const tabs = [
  { id: 'questions', label: '문제' },
  { id: 'stock', label: '안 푼 문제 수' },
] as const
type Tab = (typeof tabs)[number]['id']

export function QuestionListPage() {
  const [filter, setFilter] = useState<QuestionFilter>({})
  const [activeTab, setActiveTab] = useState<Tab>('questions')
  // 유형을 골라 목록으로 가면 앞에 연 문제와 알림을 비운다
  const [tableKey, setTableKey] = useState(0)
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})

  function moveTo(tab: Tab) {
    setActiveTab(tab)
    tabRefs.current[tab]?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-title">문제 목록</h1>
      <div role="tablist" aria-label="콘텐츠 관리" className="flex flex-wrap gap-2 border-b border-line pb-3">
        {tabs.map(({ id, label }) => (
          <Button
            key={id}
            ref={(node) => {
              tabRefs.current[id] = node
            }}
            id={`${id}-tab`}
            role="tab"
            aria-controls={`${id}-panel`}
            aria-selected={activeTab === id}
            tabIndex={activeTab === id ? 0 : -1}
            variant={activeTab === id ? 'primary' : 'secondary'}
            onClick={() => setActiveTab(id)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              moveTo(id === 'questions' ? 'stock' : 'questions')
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <section id="questions-panel" role="tabpanel" aria-labelledby="questions-tab" hidden={activeTab !== 'questions'}>
        <QuestionTable key={tableKey} filter={filter} onChange={setFilter} />
      </section>
      <section id="stock-panel" role="tabpanel" aria-labelledby="stock-tab" hidden={activeTab !== 'stock'}>
        {activeTab === 'stock' && (
          <StockTable
            onSelectType={(type) => {
              setFilter({ type })
              setTableKey((key) => key + 1)
              moveTo('questions')
            }}
          />
        )}
      </section>
    </div>
  )
}
