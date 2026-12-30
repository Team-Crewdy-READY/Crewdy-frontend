import type { ChoiceKey, WordCard } from '@/features/learning/types'

/** 직접 지어낸 가짜 단어다 (D-010). 원본은 docs/03-design/가상데이터.md 3장이고, 정답은 이 폴더 밖으로 내보내지 않는다. */
export interface MockWord extends WordCard {
  choices: Record<ChoiceKey, string>
  answer: ChoiceKey
}

export const words: MockWord[] = [
  { wordId: 1, word: 'invoice', choices: { A: '창고', B: '청구서', C: '미루다', D: '일시적인' }, answer: 'B', meaning: '청구서', example: 'Please send the invoice by email.', exampleMeaning: '청구서를 이메일로 보내 주세요.' },
  { wordId: 2, word: 'deadline', choices: { A: '마감 기한', B: '지원자', C: '비용을 돌려주다', D: '믿을 만한' }, answer: 'A', meaning: '마감 기한', example: 'The deadline is next Tuesday.', exampleMeaning: '마감 기한은 다음 주 화요일이다.' },
  { wordId: 3, word: 'warehouse', choices: { A: '행사 장소', B: '개조하다', C: '가격이 알맞은', D: '창고' }, answer: 'D', meaning: '창고', example: 'The boxes are stored in the warehouse.', exampleMeaning: '상자들은 창고에 보관되어 있다.' },
  { wordId: 4, word: 'applicant', choices: { A: '미루다', B: '점검하다', C: '지원자', D: '비어 있는' }, answer: 'C', meaning: '지원자', example: 'Each applicant must bring a photo.', exampleMeaning: '지원자는 모두 사진을 가져와야 한다.' },
  { wordId: 5, word: 'venue', choices: { A: '비용을 돌려주다', B: '행사 장소', C: '협상하다', D: '여행 일정표' }, answer: 'B', meaning: '행사 장소', example: 'The venue holds two hundred people.', exampleMeaning: '그 행사 장소에는 200명이 들어간다.' },
  { wordId: 6, word: 'postpone', choices: { A: '미루다', B: '개조하다', C: '일시적인', D: '재고 목록' }, answer: 'A', meaning: '미루다', example: 'We had to postpone the picnic.', exampleMeaning: '우리는 소풍을 미뤄야 했다.' },
  { wordId: 7, word: 'reimburse', choices: { A: '점검하다', B: '믿을 만한', C: '배송품', D: '비용을 돌려주다' }, answer: 'D', meaning: '비용을 돌려주다', example: 'The company will reimburse your taxi fare.', exampleMeaning: '회사가 택시비를 돌려줄 것이다.' },
  { wordId: 8, word: 'renovate', choices: { A: '협상하다', B: '가격이 알맞은', C: '개조하다', D: '동료' }, answer: 'C', meaning: '개조하다', example: 'They plan to renovate the lobby.', exampleMeaning: '그들은 로비를 개조할 계획이다.' },
  { wordId: 9, word: 'inspect', choices: { A: '일시적인', B: '점검하다', C: '비어 있는', D: '신속하게' }, answer: 'B', meaning: '점검하다', example: 'Workers inspect the bridge every year.', exampleMeaning: '작업자들이 해마다 다리를 점검한다.' },
  { wordId: 10, word: 'negotiate', choices: { A: '협상하다', B: '믿을 만한', C: '여행 일정표', D: '자주' }, answer: 'A', meaning: '협상하다', example: 'Both sides agreed to negotiate.', exampleMeaning: '양쪽은 협상하기로 했다.' },
  { wordId: 11, word: 'temporary', choices: { A: '가격이 알맞은', B: '재고 목록', C: '청구서', D: '일시적인' }, answer: 'D', meaning: '일시적인', example: 'This is only a temporary office.', exampleMeaning: '이곳은 일시적인 사무실일 뿐이다.' },
  { wordId: 12, word: 'reliable', choices: { A: '비어 있는', B: '배송품', C: '믿을 만한', D: '마감 기한' }, answer: 'C', meaning: '믿을 만한', example: 'She is a reliable coworker.', exampleMeaning: '그 사람은 믿을 만한 동료다.' },
  { wordId: 13, word: 'affordable', choices: { A: '여행 일정표', B: '가격이 알맞은', C: '동료', D: '창고' }, answer: 'B', meaning: '가격이 알맞은', example: 'The cafe serves affordable lunches.', exampleMeaning: '그 카페는 가격이 알맞은 점심을 판다.' },
  { wordId: 14, word: 'vacant', choices: { A: '비어 있는', B: '재고 목록', C: '신속하게', D: '지원자' }, answer: 'A', meaning: '비어 있는', example: 'The third floor is still vacant.', exampleMeaning: '3층은 아직 비어 있다.' },
  { wordId: 15, word: 'itinerary', choices: { A: '배송품', B: '자주', C: '행사 장소', D: '여행 일정표' }, answer: 'D', meaning: '여행 일정표', example: 'Check your itinerary before you leave.', exampleMeaning: '떠나기 전에 여행 일정표를 확인하세요.' },
  { wordId: 16, word: 'inventory', choices: { A: '동료', B: '청구서', C: '재고 목록', D: '미루다' }, answer: 'C', meaning: '재고 목록', example: 'We update the inventory every month.', exampleMeaning: '우리는 매달 재고 목록을 고친다.' },
  { wordId: 17, word: 'shipment', choices: { A: '신속하게', B: '배송품', C: '마감 기한', D: '비용을 돌려주다' }, answer: 'B', meaning: '배송품', example: 'The shipment arrived this morning.', exampleMeaning: '배송품이 오늘 아침에 도착했다.' },
  { wordId: 18, word: 'colleague', choices: { A: '동료', B: '자주', C: '창고', D: '개조하다' }, answer: 'A', meaning: '동료', example: 'My colleague answered the phone.', exampleMeaning: '동료가 전화를 받았다.' },
  { wordId: 19, word: 'promptly', choices: { A: '청구서', B: '지원자', C: '점검하다', D: '신속하게' }, answer: 'D', meaning: '신속하게', example: 'He promptly replied to the letter.', exampleMeaning: '그는 편지에 신속하게 답했다.' },
  { wordId: 20, word: 'frequently', choices: { A: '마감 기한', B: '행사 장소', C: '자주', D: '협상하다' }, answer: 'C', meaning: '자주', example: 'The bus runs frequently on weekdays.', exampleMeaning: '평일에는 버스가 자주 다닌다.' },
]
