import type { ComponentProps } from 'react'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary'
  /** 처리 중이면 두 번 눌리지 않게 막는다. */
  pending?: boolean
}

const variants = {
  primary: 'bg-primary text-white enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed',
  secondary: 'border border-primary bg-white text-primary enabled:hover:bg-selected',
}

export function Button({ variant = 'primary', pending = false, disabled, className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={`inline-flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-small font-bold transition-colors disabled:cursor-not-allowed disabled:border-disabled disabled:bg-disabled disabled:text-disabled-text ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
