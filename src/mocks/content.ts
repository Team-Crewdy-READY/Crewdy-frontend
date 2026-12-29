import type { QuestionDetail, QuestionPage, QuestionStatus, QuestionStock, QuestionSummary, StatusChange } from '@/features/content/types'
import type { FieldError } from '@/shared/api/client'
import { me } from './account'
import { MockError, type MockHandler } from './handler'
import { paginate } from './paging'
import { questions } from './questions'

/** 가상데이터 6-4: 난이도 1~5의 [공개한 문제 수, 적게 남은 다섯 사람의 평균]. 24문제의 수와는 맞지 않는다 */
const STOCK: Record<string, [number, number][]> = {
  품사: [[12, 9], [20, 12], [40, 8], [18, 11], [6, 5]],
  '문장 구조': [[8, 7], [16, 11], [32, 10], [14, 9], [4, 4]],
  시제: [[10, 8], [18, 9], [36, 3], [16, 6], [6, 5]],
  준동사: [[8, 7], [14, 10], [30, 12], [12, 8], [4, 3]],
  전치사: [[12, 8], [22, 6], [40, 2], [20, 4], [8, 7]],
  접속사: [[6, 5], [14, 7], [28, 5], [12, 6], [0, 0]],
  '문맥 어휘': [[14, 11], [24, 15], [44, 18], [22, 14], [10, 9]],
  '관용 표현': [[4, 4], [10, 8], [24, 11], [10, 7], [0, 0]],
}
const STATUSES: unknown[] = ['PUBLISHED', 'HIDDEN'] satisfies QuestionStatus[]
const REASON_CODES: unknown[] = ['WRONG_ANSWER', 'WRONG_CONTENT', 'RIGHTS', 'OTHER']
const MAX_REASON_LENGTH = 200
const MIN_LEARNERS = 5

export const stock = { activeLearnerCount: 24 }

/** 숨기고 다시 공개한 것은 새로고침하면 처음으로 돌아간다. 최근에 등록한 것부터다 */
let details: QuestionDetail[] = []

export function resetContent() {
  stock.activeLearnerCount = 24
  details = questions
    .map(({ questionId, type, level, sentence, choices, answer, explanation, choiceReasons, translation }): QuestionDetail => ({
      questionId,
      code: `FAKE-${String(questionId).padStart(4, '0')}`,
      part: 5,
      type,
      level,
      source: 'PARTNER',
      status: 'PUBLISHED',
      sentence,
      choices,
      answer,
      explanation,
      choiceReasons,
      translation,
      provider: '가짜 제공처',
      permissionStatus: 'ALLOWED',
      hidden: null,
      replacementCode: null,
      // 문서에 값이 없어 API명세서의 예시 수를 쓴다. 문제 오류는 M1이라 0이다
      solvedCount: 12,
      openReportCount: 0,
      version: 1,
    }))
    .reverse()
}
resetContent()

/** 허락이 중지되어 숨긴 문제. [다시 공개]가 없는 화면을 본다 */
export function stopPermission(questionId: number) {
  Object.assign(find(questionId), {
    status: 'HIDDEN',
    permissionStatus: 'STOPPED',
    hidden: { reasonCode: 'RIGHTS', reason: '사용 허락이 끝남', at: `${me.today}T09:00:00+09:00` },
    version: 2,
  } satisfies Partial<QuestionDetail>)
}

const invalid = (fields: FieldError[]) => new MockError(400, 'INVALID_INPUT', '입력한 내용을 확인해 주세요.', fields)

function find(questionId: number) {
  const detail = details.find((item) => item.questionId === questionId)
  if (!detail) throw new MockError(404, 'NOT_FOUND', '찾을 수 없어요.')
  return detail
}

/** 목록에는 정답과 해설을 넣지 않는다 */
const toSummary = ({ questionId, code, part, type, level, source, status, sentence, openReportCount }: QuestionDetail): QuestionSummary => ({
  questionId, code, part, type, level, source, status, sentence, openReportCount,
})

function getList(query: URLSearchParams): QuestionPage {
  const part = query.get('part')
  const type = query.get('type')
  const status = query.get('status')
  const fields: FieldError[] = []
  if (part !== null && !/^[1-7]$/.test(part)) fields.push({ name: 'part', message: '파트를 골라 주세요.' })
  if (status !== null && !STATUSES.includes(status)) fields.push({ name: 'status', message: '상태를 골라 주세요.' })
  if (fields.length) throw invalid(fields)
  const matched = details.filter(
    (item) => (part === null || item.part === Number(part)) && (type === null || item.type === type) && (status === null || item.status === status),
  )
  return paginate(matched.map(toSummary), query)
}

function changeStatus(questionId: number, body: unknown): QuestionDetail {
  const change = (body ?? {}) as StatusChange
  const fields: FieldError[] = []
  if (!STATUSES.includes(change.status)) fields.push({ name: 'status', message: '상태를 골라 주세요.' })
  if (change.status === 'HIDDEN' && !REASON_CODES.includes(change.reasonCode)) fields.push({ name: 'reasonCode', message: '이유를 골라 주세요.' })
  if (change.status === 'PUBLISHED' && 'reasonCode' in change) fields.push({ name: 'reasonCode', message: '다시 공개할 때는 넣지 않아요.' })
  if (typeof change.reason !== 'string' || !change.reason.trim() || change.reason.length > MAX_REASON_LENGTH) {
    fields.push({ name: 'reason', message: '이유를 200자까지 적어 주세요.' })
  }
  if (fields.length) throw invalid(fields)

  const detail = find(questionId)
  const blocked = change.status === 'PUBLISHED' && (detail.permissionStatus !== 'ALLOWED' || detail.replacementCode !== null)
  if (detail.status === change.status || blocked) {
    throw new MockError(409, 'INVALID_QUESTION_STATUS', '지금 상태에서는 바꿀 수 없어요.')
  }
  detail.status = change.status
  detail.hidden = change.status === 'HIDDEN' ? { reasonCode: change.reasonCode, reason: change.reason, at: `${me.today}T09:00:00+09:00` } : null
  detail.version += 1
  return detail
}

function getStock(): QuestionStock {
  const { activeLearnerCount } = stock
  return {
    activeLearnerCount,
    items: Object.entries(STOCK).flatMap(([type, levels]) =>
      levels.map(([publishedCount, average], index) => ({
        part: 5,
        type,
        level: index + 1,
        publishedCount,
        lowUnsolvedAverage: activeLearnerCount < MIN_LEARNERS ? null : average,
      })),
    ),
  }
}

export const contentHandlers: MockHandler[] = [
  { method: 'GET', path: '/api/admin/questions', handle: ({ query }) => getList(query) },
  { method: 'GET', path: '/api/admin/questions/:questionId', handle: ({ params }) => find(Number(params.questionId)) },
  { method: 'PATCH', path: '/api/admin/questions/:questionId', handle: ({ params, body }) => changeStatus(Number(params.questionId), body) },
  { method: 'GET', path: '/api/admin/question-stock', handle: getStock },
]
