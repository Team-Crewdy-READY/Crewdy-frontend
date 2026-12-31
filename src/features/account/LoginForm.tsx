import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { ErrorState } from '@/shared/ui/ErrorState'
import { Input } from '@/shared/ui/Input'
import { PasswordInput } from './PasswordInput'
import { useLogin } from './queries'

/** 막힌 시간이 끝날 때까지 남은 초. 화면을 껐다 켜도 맞게 끝나는 시각으로 센다 */
function useSecondsLeft(error: Error | null) {
  const [left, setLeft] = useState(0)
  const seconds = error instanceof ApiError ? (error.retryAfterSeconds ?? 0) : 0
  useEffect(() => {
    const end = Date.now() + seconds * 1_000
    const count = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1_000)))
    count()
    if (seconds === 0) return
    const timer = setInterval(count, 1_000)
    return () => clearInterval(timer)
  }, [error, seconds])
  return left
}

/** 로그인하면 GET /api/me의 값이 채워진다. 어디로 갈지는 LoginPage가 정한다 */
export function LoginForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const login = useLogin()
  const [empty, setEmpty] = useState<Record<string, string>>({})
  const secondsLeft = useSecondsLeft(login.error)
  const error = login.error instanceof ApiError ? login.error : null
  const errorOf = (name: string) => empty[name] ?? error?.fields.find((field) => field.name === name)?.message
  const failed = error?.code === 'LOGIN_FAILED'
  const blocked = error?.status === 429
  // 언제 풀리는지 모르면 다시 누를 때까지 알림을 둔다
  const stillBlocked = blocked && (secondsLeft > 0 || error.retryAfterSeconds === null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (login.isPending || secondsLeft > 0) return
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    // 비밀번호의 공백은 지우지 않는다 (D-097)
    const password = String(data.get('password'))
    const errors: Record<string, string> = {}
    if (!email) errors.email = '이메일을 넣어 주세요.'
    if (!password) errors.password = '비밀번호를 넣어 주세요.'
    setEmpty(errors)
    if (Object.keys(errors).length === 0) login.mutate({ email, password })
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Input name="email" label="이메일" type="email" autoComplete="username" autoCapitalize="none" error={errorOf('email')} />
      <PasswordInput name="password" label="비밀번호" autoComplete="current-password" error={errorOf('password')} />
      {failed && (
        <p role="alert" className="text-small text-wrong">
          이메일이나 비밀번호가 맞지 않아요
        </p>
      )}
      {stillBlocked && (
        // 남은 초는 1초마다 바뀌어 화면 읽기 프로그램에는 한 번만 알린다
        <p role="alert" className="text-small text-wrong">
          잠시 뒤에 다시 시도해 주세요.
        </p>
      )}
      {login.isError && !failed && !blocked && !error?.fields.length ? (
        <ErrorState message="로그인하지 못했어요. 넣은 값은 그대로 있어요." onRetry={() => formRef.current?.requestSubmit()} />
      ) : (
        <Button type="submit" className="py-4" pending={login.isPending} disabled={secondsLeft > 0}>
          {secondsLeft > 0 ? `${secondsLeft}초 뒤에 다시 할 수 있어요` : login.isPending ? '로그인하는 중' : '로그인'}
        </Button>
      )}
    </form>
  )
}
