import type { HiddenReasonCode } from './types'

export const hiddenReasonLabels: Record<HiddenReasonCode, string> = {
  WRONG_ANSWER: '정답이 틀림',
  WRONG_CONTENT: '그 밖의 내용이 틀림',
  RIGHTS: '권리 확인',
  OTHER: '다른 이유',
}
