import { ErrorState } from '@/shared/ui/ErrorState'

/** 화면을 그리다가 난 오류. 오류의 내용은 보이지 않는다. */
export function RouteError() {
  return <ErrorState message="화면을 열지 못했어요" onRetry={() => location.reload()} />
}
