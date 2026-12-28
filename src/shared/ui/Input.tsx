import { useId, type ComponentProps } from 'react'

interface InputProps extends ComponentProps<'input'> {
  label: string
  error?: string
}

export function Input({ label, error, id, className = '', ...props }: InputProps) {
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
      {error && (
        <p id={errorId} className="text-small text-wrong">
          {error}
        </p>
      )}
    </div>
  )
}
