import { useId, type ComponentProps } from 'react'

interface InputProps extends ComponentProps<'input'> {
  label: string
  error?: string
  /** 칸을 떠날 때 이유를 보이는 칸이면 자리를 비워 둔다. 아래가 밀리면 다음 칸을 누른 것이 빗나간다 */
  reserveError?: boolean
}

export function Input({ label, error, reserveError = false, id, className = '', ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={inputId} className="text-small">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-touch rounded-lg border bg-white px-3 disabled:bg-disabled disabled:text-disabled-text ${error ? 'border-wrong' : 'border-field-line'}`}
        {...props}
      />
      {(error || reserveError) && (
        <p id={errorId} className="min-h-[1lh] text-small text-wrong">
          {error}
        </p>
      )}
    </div>
  )
}
