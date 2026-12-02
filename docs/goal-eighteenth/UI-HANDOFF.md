# UI 전면 손질 인수인계 (18회차, 클라우드 세션용)

## 한 줄 목표
KeepBoard 화면이 "AI가 만든 데모"처럼 보이지 않고, 보드게임을 좋아하는 사람이 편하게 쓰는 앱처럼 느껴지게 한다.

## 사용자 피드백 (원문 요지)
- "아직도 AI 티가 나고, 친근하게 다가오는 느낌이 아니다. 너무 데모 느낌이다."
- 순서가 복잡하지 않아야 하고, 바로 이해돼야 하며, 필요 없는 말이 없어야 한다.
- 추정 위치에 "추정"이라는 글자를 쓰지 않는다. "?"나 작은 표시로만 나타낸다.

## 첫 사용자와 핵심 흐름 (인터뷰로 확정, 바꾸지 말 것)
- 첫 사용자: 긴 전략 게임 마니아. 첫 게임: 트와일라잇 임페리움 4(TI4).
- 저장 흐름: "테이블 저장" → 사진 여러 장 찍기 → "완료" → 끝. 읽기는 뒤에서 진행하고, 화면을 떠나도 된다.
- 되돌리기 화면: 사진을 펴서 만든 맵(확대 가능)과 옆의 짧은 숫자 목록, 원사진은 한 번 탭으로 본다.
- 정정: 맵에서 칸이나 말을 탭하면 아래에서 시트가 올라오고 그 자리에서 바로 고친다. 끌어 내려서 닫는다.
- 숨은 정보(덮인 카드 등)는 다루지 않는다. 저장할 때 질문하지 않는다.

## 범위
- **할 일:** 시각 디자인(색·글꼴·간격·모서리·그림자·아이콘·빈 상태·로딩·움직임)과 문구(짧고 사람 말투, 기술 용어 0)를 전면 손질한다.
- **주요 화면 (우선순위 순):**
  1. 홈과 새 판 만들기(게임 고르기)
  2. TI4 세션: "테이블 저장" 버튼과 카메라(`src/Capture.tsx`)
  3. 읽는 중 상태
  4. 맵 되돌리기 화면(`src/PhotoMapBoard.tsx`, `src/photo-map-board.css`, `src/RestorationSceneView.tsx`)
  5. 정정 시트(`src/PieceSheet.tsx`, `src/ui.tsx`의 `Modal`)
- **TI4 이외 게임:** 공통 컴포넌트와 디자인 토큰(`src/styles.css` `:root`)을 바꾸면 함께 좋아지는 정도면 된다. 게임별 화면을 따로 손대지는 않는다.
- **하지 않을 것:**
  - 판독·서버 로직, 데이터 형식, 저장 API, 게임 자산(`public/game-art`, `gamepacks/`)
  - 판독 결과 정확도 작업
  - 새 기능 추가
  - 유료 판독. 이 세션에는 키가 없고, 키를 찾거나 만들지 않는다.

## "AI 티/데모 티"로 보는 것 (고쳐야 할 신호)
- 사방이 같은 파란색(#1f6feb) 강조, 둥근 카드와 옅은 그림자의 반복, 의미 없는 배지와 칩
- 설명문과 안내문이 많음, 상태를 질문형으로 말함("모름", "미확정", "미등록"), 영어 섞인 기술어
- 모든 요소의 무게가 같아 어디를 봐야 할지 모름(위계 없음)
- 빈 상태와 로딩이 회색 글자 한 줄뿐, 누를 때 반응 없음, 갑자기 나타나고 사라짐
- 아이콘과 이모지의 남용, 장식용 육각 패턴(`--hex`)

## 원하는 느낌
- 보드게임 테이블 위의 도구: 차분한 바탕, 손에 익는 큰 버튼 하나, 게임 맵이 주인공
- 글은 이름표 위주로 둔다. 한 화면에 할 일은 하나다.
- 강조색은 한 곳에만 쓴다(주 버튼).
- 눌렀을 때 바로 반응한다(`:active` 100~160ms). 시트는 자연스럽게 올라오고 내려간다.

## 꼭 지킬 모바일 규칙 (이미 들어간 것은 유지)
- 탭 하이라이트 끔
- `touch-action:manipulation`
- `:hover`는 `@media (hover:hover) and (pointer:fine)` 안에 둔다.
- 높이는 `dvh`, 안쪽 스크롤은 `overscroll-behavior:contain`
- 누를 수 있는 대상은 44px 이상
- 입력칸 글자는 16px 이상, 확대 막지 않음
- 아래 고정 요소는 `env(safe-area-inset-bottom)`을 쓴다.
- 390×844(세로)와 844×390(가로)에서 단어 중간 끊김 0, 글자 잘림 0, 가로 넘침 0

## 고치면 안 되는 시험
- 전체 `npm test`와 `npm run build`가 통과해야 한다(현재 2059 중 2058 통과, 1 건너뜀, 실패 0).
- 화면 문구를 바꾸면 그 문구를 찾는 시험이 깨질 수 있다. 시험이 지키려는 **의도**(예: 저장 버튼이 하나, 질문형 문구 0, 44px)는 유지하고, 문구만 맞춰 고친다. 시험을 지워서 통과시키지 않는다.
- 관련 시험:
  - `tests/table-save-ui.test.ts`
  - `tests/ti4-photo-map-criteria.test.ts`
  - `tests/ti4-review-fixes.test.ts`
  - `tests/photo-map-projection.test.ts`
  - `tests/test-photo-reading-flow.test.ts`

## 화면 확인 방법 (판독 없이 합성 데이터로)
1. `python3 -I docs/goal-eighteenth/review/make-ti4-photos.py /tmp/ti4photos`
   - 합성 TI4 사진 3장과 `manifest.json`을 만든다. PIL이 필요하다.
2. `npx tsx docs/goal-eighteenth/review/serve-ti4-phone.mts --photos /tmp/ti4photos --delay 3000`
   - 실제 앱과 가짜 판독기로 띄운다. 어떤 사진을 올려도 차례대로 은하, 빨강 판넬, 파랑 판넬 결과가 나온다.
   - 포트는 출력이나 `~/KeepBoard-private/round18/review/serve-manifest.json`에서 확인한다.
   - `serve-ti4.mts`는 사진 왼쪽 위 표식색으로 사진을 알아보는 원래 버전이다.
3. Playwright(Chromium)로 390×844와 844×390 화면을 찍어 전후를 비교한다.
   - 흐름: 새 판 → 트와일라잇 임페리움 4 → 테이블 저장 → 사진 2~3장 업로드 → 완료 → 읽는 중 → 맵 → 칸 탭 → 시트 → 닫기
   - 측정 도구: `docs/goal-eighteenth/review/c1-visible-strings.js`(보이는 문구 수), `c2-words-targets.js`(단어 끊김·44px), `tools/compact-ui-metrics.mjs`

- `AGENTS.md`의 UI 라운드 전후 지표를 함께 보고한다.
  - 단어 중간 끊김
  - 질문형 상태 문구
  - 칩 반복
  - 화면 잘림
  - 첫 화면 내용 비율

## 산출물
- 코드 변경. 이 브랜치에서 작업하고 같은 브랜치로 푸시한다. PR은 만들지 않는다.
- `docs/goal-eighteenth/UI-RESULT.md`(쉬운 한국어, 짧게)
  - 바꾼 것 목록
  - 화면별 전후 스크린샷 경로(`docs/goal-eighteenth/ui-shots/`)
  - 시험 결과 숫자
  - 사용자가 휴대폰에서 직접 봐야 할 것(실기기에서만 확인되는 항목)
- 판단이 필요했던 지점은 결과 문서 끝에 "결정 필요"로 짧게 남긴다.

## 참고 문서
- `docs/goal-eighteenth/DIRECTION.md`: 방향
- `docs/goal-eighteenth/NEEDS.md`: 사용자 니즈 조사
- `docs/goal-eighteenth/PLAN-TI4.md`: 1~3번 작업 계획과 완성 기준
- `docs/goal-eighteenth/RESULTS.md`: 결과
- `docs/goal-eighteenth/REVIEW-TI4.md`: 브라우저 검수
- `AGENTS.md`: 공통 규칙. 키 파일 열지 않음, 유료 판독 금지, `.keepboard/` 출력 금지
