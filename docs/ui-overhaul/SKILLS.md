# UI 손질에 쓸 스킬

2026년 말 기준으로 많이 쓰이는 UI 스킬을 모았다. 그중 KeepBoard(모바일 웹 우선 도구, "AI 티·데모 티" 제거, 색 유지)에 맞는 것만 `.claude/skills/`에 넣었다. 출처와 라이선스는 `.claude/skills/SOURCES.md`에 있다.

## 넣은 스킬

| 스킬 | 쓰는 곳 | PLAN 단계 |
|---|---|---|
| **impeccable** (Paul Bakaus) | 이미 있는 화면을 진단하고 다듬는다. `distill`(덜어내기), `quieter`(차분하게), `clarify`(문구), `layout`·`typeset`(위계·글자), `adapt`(가로·세로), `polish`(마무리), `audit`(점검). 이 앱은 "Operate(도구)" 모드로 다룬다. | 전 단계 |
| **web-design-guidelines** (Vercel) | 접근성, 폼, 터치, 애니메이션 규칙 100여 개에 비추어 코드를 검사한다. 규칙 파일이 함께 들어 있어 네트워크가 필요 없다. | 단계마다 끝날 때 |
| **mobile-native** (Emil Kowalski) | 탭 하이라이트, hover 고착, `dvh`, 입력 확대, safe-area, 스크롤 전파를 다룬다. 우리 모바일 규칙과 같은 내용이다. | 1·2단계 |
| **gestures** (Emil Kowalski) | 손가락을 그대로 따라오고, 끌어 내려 닫히는 아래 시트를 만든다. | 4단계 정정 시트, 7단계 |
| **emil-design-eng** (Emil Kowalski) | 누름 반응(`:active`), 전환 시간, 작은 상호작용을 다룬다. | 1·3·5단계 |
| **review-animations** (Emil Kowalski) | 움직임을 검토한다(300ms 이하 등). 직접 불러야 동작한다. | 마무리 |

## 뺀 스킬과 이유

- **frontend-design (Anthropic)**: 설치 수가 가장 많지만 새 화면을 "과감하고 독특하게" 만드는 데 맞춰져 있다. 차분한 도구라는 방향과 다르고, impeccable이 이 스킬에서 출발해 더 넓게 다룬다.
- **taste-skill (Leonxlnx)**: 회사 소개·랜딩 페이지용이다(히어로 연출, 셰이더). 우리 앱과 맞지 않는다.
- **UI/UX Pro Max**: 스타일과 팔레트 목록 위주라서 결과가 평범해지기 쉽다는 평가가 있다.
- **writing-guidelines (Vercel)**: 영어 문서용이고, 매번 네트워크에서 규칙을 받아온다. 문구는 PLAN의 한국어 문구 규칙과 impeccable `clarify`로 다룬다.
- **break-ui (Emil Kowalski)**: 화면에 "최악 데이터" 전환 장치를 추가한다. 우리 지표 스크립트가 끊김과 잘림을 이미 잰다.

## 쓰는 방법

- 스킬끼리 충돌하면 **PLAN.md와 사용자 방향이 우선**한다. 정해진 색(토마토색 강조 1개)은 바꾸지 않고, 쓰는 곳만 줄인다.
- impeccable 실행기(scripts)는 넣지 않았다. 화면 확인은 `docs/ui-overhaul/metrics.mjs`와 Playwright로 한다.
- 판독·서버 로직, 데이터, API, 게임 자산은 바꾸지 않는다는 금지 사항은 스킬과 관계없이 지킨다.
