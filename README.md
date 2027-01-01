# Crewdy-frontend

Vite + React 앱 하나 (학습자·관리자). 구조는 [코드컨벤션_FE](https://github.com/Team-Crewdy-READY/Crewdy-docs/blob/develop/docs/05-convention/코드컨벤션_FE.md), 버전은 [기술스택](https://github.com/Team-Crewdy-READY/Crewdy-docs/blob/develop/docs/01-overview/기술스택.md).

무엇을 만드는지는 [도메인 문서](https://github.com/Team-Crewdy-READY/Crewdy-docs/blob/develop/docs/02-planning/domains/README.md)의 「프론트엔드」 절에 있다.

**지금은 가짜 데이터로 움직이는 프로토타입만 만든다.** 화면 목록은 [기획안 4장](https://github.com/Team-Crewdy-READY/Crewdy-docs/blob/develop/docs/02-planning/토익_학습앱_기획안.md)에 있다.

## 실행

Node.js 24가 필요하다. `pnpm`이 없으면 아래의 `pnpm`을 `corepack pnpm`으로 바꿔 쓴다.

```
pnpm install
pnpm dev
```

| 명령 | 데이터 |
| --- | --- |
| `pnpm dev` · `pnpm build:mock` | 가짜 데이터. 서버가 없어도 된다 |
| `pnpm dev:server` · `pnpm build` | 실서버. 개발할 때는 `/api`를 `localhost:8080`의 백엔드로 넘긴다 |

**가짜 데이터에는 정답이 있어서 `pnpm build`에는 넣지 않는다.** 들어가면 CI가 실패한다. 서버를 배포하기 전까지 Vercel은 `build:mock`을 쓴다 (`vercel.json`).

올리기 전에 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`를 돌린다.

## 화면을 만들 때

- 맡은 화면은 `src/pages/`의 파일에서 시작한다. 경로와 메뉴는 이미 이어져 있다 (`src/app/routes.tsx`).
- 문제를 푸는 화면은 `SolvingFrame`으로 감싼다. 아래쪽 메뉴가 숨고 나가기와 진행이 보인다.
- 색·글자·여백은 `src/index.css`에 있는 이름만 쓴다 (`bg-primary`, `text-small`, `p-4`). 없는 값은 클래스가 만들어지지 않는다.
- 새 API는 `features/<도메인>/`의 `types.ts`·`api.ts`·`queries.ts`에 쓰고, 가짜 응답은 `mocks/`에 도메인 파일로 만들어 `mocks/server.ts`에 더한다.
- 주소 끝에 `?mock=loading`이나 `?mock=error`를 붙이면 불러오는 중과 오류 화면을 볼 수 있다. `&api=/api/me/plan`을 더하면 그 API만 그렇게 된다.
- 앱은 로그인된 채로 시작한다. `?mock=expired`를 붙이면 로그인이 끝난 채로 시작하고, 다시 로그인할 가짜 계정은 `src/mocks/auth.ts`에 있다. 가입과 비밀번호 재설정은 `/signup?mock=expired`, `/password/reset?mock=expired`로 연다. 인증번호는 늘 `123456`이고 브라우저 콘솔에도 보인다. `/admin`으로 시작하는 주소로 열면 콘텐츠 관리자다.
- `?time=23:44:50`을 붙이면 앱을 연 시각이 그때(KST)가 된다. 종료 알림을 볼 때 `?state=l2&time=23:44:50`처럼 쓴다.
- `?state=l2`를 붙이면 며칠 푼 사람으로 시작한다. 홈의 상태는 `skipped`, `solving`, `done`, `noweak`, `short`, `empty`다 (`src/mocks/scenarios.ts`). `l3`는 AI 분석에 동의하지 않은 사람이다. `closed`는 자정이 지난 화면이라 새 답을 내면 다음 날로 넘어가고, `nextday`는 넘어간 뒤다. 분석 칸은 `l2done`(기다린 뒤 AI 예시 문장), `pending`(계속 기다림), `fallback`(정해진 문장), `done`(분석 없음)이고, 개념 자료는 `lesson`에만 있다. 콘텐츠 관리는 `rights`(허락이 중지된 문제), `fewlearners`(학습한 사람이 5명보다 적음)다.
- 답은 메모리에만 남아서 새로고침하면 처음으로 돌아간다.

## 옮겨 온 이력

이 코드는 Crewdy-docs의 `frontend/`에서 이력과 함께 옮겼다. **옛 커밋 메시지의 `#66` 같은 번호는 docs 레포의 이슈와 PR 번호다.** 이 레포의 번호가 아니다.
