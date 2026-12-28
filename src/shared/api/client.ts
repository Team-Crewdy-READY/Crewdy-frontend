export interface FieldError {
  name: string
  message: string
  row?: number | null
}

/** 응답이 없으면(연결 끊김) status가 0, code가 '-'다. 화면은 message가 아니라 code로 동작을 나눈다 (API명세서 1-6). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: FieldError[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** features/<도메인>/api.ts에서만 부른다. CSRF 토큰과 401 처리는 M1에서 로그인과 함께 더한다. */
export async function request<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, '-', '연결이 끊겼어요. 다시 시도해 주세요.')
  }
  if (response.status === 204) return undefined as T
  const json = await response.json().catch(() => null)
  if (!response.ok || json === null) {
    throw new ApiError(response.status, json?.code ?? 'INTERNAL_ERROR', json?.message ?? '잠시 뒤 다시 시도해 주세요.', json?.fields)
  }
  return json as T
}
