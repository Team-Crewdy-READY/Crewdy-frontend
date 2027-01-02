import { Button } from './Button'
import { Icon } from './Icon'

interface ErrorStateProps {
  message?: string
  /** 지금은 다시 시도하면 안 될 때 막는다 */
  disabled?: boolean
  /** 폼 안에서 비우면 제출 버튼이 된다. 그래야 Enter로도 다시 보낸다 */
  onRetry?: () => void
}

export function ErrorState({ message = '불러오지 못했어요', disabled, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
      <p className="text-wrong">{message}</p>
      <Button type={onRetry ? 'button' : 'submit'} disabled={disabled} onClick={onRetry}>
        <Icon name="reset" /> 다시 시도
      </Button>
    </div>
  )
}
