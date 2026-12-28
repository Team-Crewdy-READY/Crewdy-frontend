import { Button } from './Button'
import { Icon } from './Icon'

interface ErrorStateProps {
  message?: string
  onRetry: () => void
}

export function ErrorState({ message = '불러오지 못했어요', onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
      <p className="text-wrong">{message}</p>
      <Button onClick={onRetry}>
        <Icon name="reset" /> 다시 시도
      </Button>
    </div>
  )
}
