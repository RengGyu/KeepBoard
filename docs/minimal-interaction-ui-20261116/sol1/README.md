# Sol1 B1–10 UI 인계

기준: e61043d. 사용자 승인 Sol/xhigh/Normal, src/CSS 및 직접 UI 검사만 수정했습니다. shared/server·원값·receipt·회원·모델 설정은 수정하지 않았습니다.

| 항목 | 구현 및 직접 근거 |
|---|---|
| B1–2 | 카드 제목은 printedName만 사용. 없으면 이름 미확인. cardType 원문은 작은 라벨 배지. 제목 2줄/keep-all/13px(미확인11px), 전체 이름 title/aria 및 기존 편집 경로 유지. |
| B3 | 단일 미상은 팩 속성명+미확인, 복수는 미확인 n. 제목의 이름 미확인과 같은 원인 배지는 표시만 중복 제외하며 원 부족 목록과 aria/title은 보존. 주사위 눈/색도 미확인으로 표시. compact category-only 대체 아트는 mount하지 않아 비동기 로딩 후 빈 틀도 생기지 않음. 실제 symbol/mapped art 경로 유지. |
| B4 | 하위 더미는 이름/장수/색띠/펼침. 공유 order=observed일 때만 첫 표시 회원의 이름을 제목으로 사용; unknown은 이름 미확인. 48px hitbox 및 같은 버튼의 CSS 펼침. 합성 Machi 40회원→40버튼/고유 qualified ID 40, unknown 순서 반례 통과. |
| B5–6 | 주 표시의 관측 용어를 사진/실물로 변경. semantic region/partition/owner별 줄 번호1부터. 내부 data-*는 유지. 기존 편집·칸·질문 진입에 scroll-margin 104px, 작업면 scroll-padding 적용. |
| B7 | 공유 displayOrder의 확정 row/column을 그대로 가로 표시(y=0). 사진 축 metadata와 원 회원순서는 보존. 390px에서 5장 기준 단위폭63.6px, 초과분은 해당 줄 x-scroll. 밀어서 보기 안내는 실제 overflow 측정 결과만 사용하며 사용자 pan을 재설정하지 않음. |
| B8 | 첫 numeric 속성 하나를 주값으로 선택. 제목과 주값 중복이면 제목만 크게 표시하고 그 속성만 제외. 별도 보조 numeric는 같은 값이어도 속성명+작은 배지 유지(1/1/1, 19, 104 반례). 규칙 출처 title 유지. |
| B9 | observed의 actual declaredPartition, 검증 slot의 partition만 공용 숨김에 사용. 사진 요청 scope는 사용하지 않음. relative도 일치 slot 선언 없으면 숨기지 않음. common_public 사진 안 player_public 영역과 선언 부재 반례 통과. 상세 정정과 기존 연결 동작 유지. |
| B10 | projectStateTemplate의 userQuestions/diagnostics, observationGapInteractions, rummikubRuleInteractions actual export를 소비. 원 issues/gaps를 질문 수로 재집계하지 않음. 단순 미독 재촬영 요구는 표시하지 않으며 raw 계산·기존 사진/정정 callback 보존. native 단순 규칙 gap과 scene 구조 상세는 접힌 상세에만 보존. 질문0이면 확인할 내용 영역 없음. |

## 검증

VERIFIED: 아래 직접 관련 검사 **60/60 PASS, 실패0**. `focused-tests.log`에 실제 TAP 기록.

```sh
node --import tsx --test tests/minimal-interaction-ui.test.ts tests/visible-piece-face.test.ts tests/observed-nesting-ui.test.ts tests/input-geometry-order-ui.test.ts tests/observation-first-ui.test.ts tests/rule-values-ui.test.ts tests/game-recognition-ui.test.ts tests/piece-readout-art.test.ts tests/reading-retake-ui.test.ts tests/rummikub-board-ui.test.ts tests/rummikub-ui-save.test.ts
```

원 ID 선택→기존 편집→answer 저장→JSON 재열기, 수동 null, 타 실물·receipt 불변, legacy 혼합·원 native 묶음 편집 회귀를 포함합니다. 기존 문구/세로 표시/진단 요구 단언만 승인된 새 표시 의미에 맞게 갱신하고 원값·ID·저장 단언은 유지했습니다.

범위 타입 검사는 `node node_modules/typescript/bin/tsc --noEmit -p docs/minimal-interaction-ui-20261116/sol1/tsconfig.scope.json`. 최종 exit은 `validation.json` 참조, 출력은 `typecheck.log`.

## 동결 및 한계

- 정확 12개 src/CSS + 9개 UI test: `source-freeze.json`. 전후 preimage는 `before/`와 `before.json`, 변경은 `delta.patch`.
- inventory SHA256: `49bb6ef6450b9ba32d77cb5ffe459219c92ec10e7459d69c59d3aa0e61a60b04`
- delta SHA256: `0688220316272931c71ef3c3b3fe14679418bf8d944f9d3c3b3151ac872c61fb`
- 합성 구조/DOM 이벤트 회귀입니다. 실제 사진 판독 정확도·최종 Chrome 390×844/844×390·실물 터치·최종 build는 이 작업자가 검증하지 않았으며 감독 소유입니다. 4줄의 실제 화면 높이/글자 잘림은 최종 Chrome 검수 대상입니다.
- 신규 provider 호출0, 전체 suite/build0, commit/stage/push/deploy0. 추가 제품 변경 없이 소유권 반환합니다.
