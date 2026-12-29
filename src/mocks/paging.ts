import { MockError } from './handler'

/** page는 0부터, size는 1~50이다 (API명세서 1-2) */
export function paginate<T>(all: T[], query: URLSearchParams) {
  const page = Number(query.get('page') ?? 0)
  const size = Number(query.get('size') ?? 20)
  const fields = []
  if (!Number.isInteger(page) || page < 0) fields.push({ name: 'page', message: '0부터 넣어 주세요.' })
  if (!Number.isInteger(size) || size < 1 || size > 50) fields.push({ name: 'size', message: '1부터 50까지 넣어 주세요.' })
  if (fields.length) throw new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', fields)
  const end = (page + 1) * size
  return { items: all.slice(page * size, end), page, hasNext: end < all.length }
}
