import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  open: boolean
  title: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
  pending?: boolean
  /** 이유를 꼭 골라야 하는 확인창처럼, 아직 누를 수 없을 때 */
  confirmDisabled?: boolean
}

export function ConfirmDialog({ open, title, confirmLabel, onConfirm, onCancel, children, pending, confirmDisabled }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Esc로 닫아도 열림 상태는 부르는 쪽이 정한다
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onCancel()
      }}
      // 브라우저가 위의 preventDefault를 무시하고 닫을 때가 있다 (Chrome에서 Esc를 거듭 누를 때)
      onClose={() => {
        if (open) ref.current?.showModal()
      }}
      className="m-auto max-h-[calc(100dvh-var(--spacing-8))] w-[calc(100%-var(--spacing-8))] max-w-learner overflow-y-auto rounded-2xl border border-line bg-white p-4 text-text backdrop:bg-text/50"
    >
      <h2 id={titleId} className="text-title">
        {title}
      </h2>
      <div className="py-4">{children}</div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          취소
        </Button>
        <Button pending={pending} disabled={confirmDisabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
