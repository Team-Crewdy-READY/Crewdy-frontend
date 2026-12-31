import { useState, type ComponentProps } from 'react'
import { Input } from '@/shared/ui/Input'

/** [보기]로 넣은 글자를 확인한다. 붙여넣기와 자동 완성은 막지 않는다 (D-097) */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, 'type' | 'labelAction'>) {
  const [shown, setShown] = useState(false)
  return (
    <Input
      {...props}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      labelAction={
        <button
          type="button"
          aria-label={shown ? '비밀번호 숨기기' : '비밀번호 보기'}
          onClick={() => setShown(!shown)}
          className="min-h-touch cursor-pointer px-2 text-small text-primary"
        >
          {shown ? '숨기기' : '보기'}
        </button>
      }
    />
  )
}
