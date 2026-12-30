import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { Input } from './Input'

beforeAll(() => {
  // jsdom에 없을 때만 채운다
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
afterEach(cleanup)

test('[컴포넌트설계 1장] 처리 중인 버튼은 눌리지 않는다', () => {
  const onClick = vi.fn()
  render(<Button pending onClick={onClick}>저장하기</Button>)
  fireEvent.click(screen.getByRole('button'))
  expect(onClick).not.toHaveBeenCalled()
})

test('[API명세서 1-6] 입력 칸은 오류 문구와 이어져 있다', () => {
  render(<Input label="목표 점수" error="5의 배수로 써 주세요" />)
  const input = screen.getByLabelText('목표 점수')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('5의 배수로 써 주세요')
})

test('[화면설계 4장] 확인창은 고른 버튼만 부르고, 처리 중에는 닫히지 않는다', () => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const dialog = (pending: boolean) => (
    <ConfirmDialog open title="숨길까요?" confirmLabel="숨기기" pending={pending} onConfirm={onConfirm} onCancel={onCancel} />
  )
  const { rerender } = render(dialog(false))
  fireEvent.click(screen.getByRole('button', { name: '숨기기' }))
  expect([onConfirm.mock.calls.length, onCancel.mock.calls.length]).toEqual([1, 0])
  fireEvent.click(screen.getByRole('button', { name: '취소' }))
  expect(onCancel).toHaveBeenCalledTimes(1)
  rerender(dialog(true))
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  expect(onCancel).toHaveBeenCalledTimes(1)
  // 브라우저가 억지로 닫아도 부르는 쪽이 열어 두었으면 다시 열린다
  const element = screen.getByRole<HTMLDialogElement>('dialog')
  element.open = false
  fireEvent(element, new Event('close'))
  expect(element.open).toBe(true)
})
