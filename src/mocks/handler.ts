import type { FieldError } from '@/shared/api/client'

export interface MockRequest {
  params: Record<string, string | undefined>
  query: URLSearchParams
  body: unknown
}

export interface MockHandler {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH'
  /** 예: /api/study/items/:itemId/answer */
  path: string
  handle: (request: MockRequest) => unknown
}

/** API명세서 1-6의 오류 응답이 된다. */
export class MockError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** 400에서만 채운다 */
    readonly fields: FieldError[] = [],
  ) {
    super(message)
  }
}
