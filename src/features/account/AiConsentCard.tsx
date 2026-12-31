import { Card } from '@/shared/ui/Card'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'
import { ConsentDetail } from './ConsentDetail'
import { useConsent, useSaveAiConsent } from './queries'

const SAVED_ON = '다음 세트부터 AI가 분석해요.'
/** 동의_문구 4장 (D-095) */
const SAVED_OFF = '이제 AI 분석을 새로 만들지 않고 기본 분석으로 보여 드려요. 마지막 AI 분석은 다음 분석이 나올 때까지 볼 수 있어요.'

export function AiConsentCard({ aiConsent }: { aiConsent: boolean }) {
  const consent = useConsent()
  const save = useSaveAiConsent()
  const text = consent.data?.items.find(({ code }) => code === 'AI_ANALYSIS')
  return (
    <Card
      title="AI 분석"
      badge={
        <button
          type="button"
          role="switch"
          aria-label="AI 분석"
          aria-checked={aiConsent}
          // 글을 읽지 못했으면 켤 수 없다. 끄는 것은 언제든 된다
          disabled={save.isPending || (!aiConsent && !text)}
          onClick={() => save.mutate(!aiConsent)}
          className="min-h-touch cursor-pointer rounded-lg border border-field-line px-4 text-small font-bold disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-text aria-checked:border-primary aria-checked:bg-selected aria-checked:text-primary"
        >
          {aiConsent ? '켜짐' : '꺼짐'}
        </button>
      }
    >
      {/* 누른 값을 다시 보낸다. 지금 값의 반대를 보내면, 저장은 됐는데 응답만 끊겼을 때 거꾸로 바뀐다 */}
      {save.isError && <ErrorState message="바꾸지 못했어요" onRetry={() => save.mutate(save.variables)} />}
      {save.isSuccess && <output className="block rounded-lg bg-selected p-3 text-small">{aiConsent ? SAVED_ON : SAVED_OFF}</output>}
      {consent.isPending && <LoadingState />}
      {consent.isError && !text && <ErrorState onRetry={() => consent.refetch()} />}
      {text && (
        <div className="text-small">
          <p>{text.label}</p>
          {text.description && <p className="text-muted">{text.description}</p>}
          {text.detail && <ConsentDetail blocks={text.detail} />}
        </div>
      )}
    </Card>
  )
}
