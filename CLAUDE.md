# CLAUDE.md — frontend

토익 학습 앱의 화면 레포다. **규칙, 명세, 결정, 이슈의 원본은 [Crewdy-toeic-docs](https://github.com/team-study-READY/Crewdy-toeic-docs)에 있다.** 이 레포에는 규칙을 다시 적지 않는다.

## 먼저 읽을 곳

- [docs의 CLAUDE.md](https://github.com/team-study-READY/Crewdy-toeic-docs/blob/develop/CLAUDE.md)와 그 안의 AI 규칙. 이 레포에서도 똑같이 지킨다.
- [코드컨벤션_FE](https://github.com/team-study-READY/Crewdy-toeic-docs/blob/develop/docs/05-convention/코드컨벤션_FE.md), [화면설계](https://github.com/team-study-READY/Crewdy-toeic-docs/blob/develop/docs/03-design/화면설계.md), [API명세서](https://github.com/team-study-READY/Crewdy-toeic-docs/blob/develop/docs/03-design/API명세서.md)

## 이 레포에서

- 이슈는 docs 레포에 있다. PR 본문 첫 줄은 `Refs team-study-READY/Crewdy-toeic-docs#번호`(일부)나 `Closes …#번호`(끝냄)다.
- 문서와 코드가 다르면 문서가 기준이다. 명세가 바뀌면 docs 레포에 PR을 열고 그 주소를 본문에 적는다.
- 이 레포는 공개다. 협력 학원의 자료, 비밀값, 개인정보를 넣지 않는다 (D-010).
- 올리기 전에 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`를 돌린다.
