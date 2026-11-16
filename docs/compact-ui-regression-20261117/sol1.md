# Sol1 compact 이름/보조 텍스트 동결

**전체 마감 게이트는 대기 중입니다.** 이번 worker는 전체 `npm test`/build/Chrome22조건을 실행하지 않았으며 감독이 담당합니다. 아래 집중 검사는 개발 근거이고 제품 완료·실제 단어 분리 0의 증거가 아닙니다.

**VERIFIED:** 소유 src5 + UI test4 파일을 동결했습니다. 제목은 exact `printedName`/`name`/`title`(대소문자 무관) 또는 속성 label의 `이름` 선언만 사용합니다. 카드 이름이 없으면 `이름 미확인`, 비카드는 실제 요청된 이름 속성이 있을 때만 미상 제목을 둡니다. 기타 known text/enum은 원 `rawText` 한 줄 칩이며 이름으로 승격하지 않습니다. 선언된 component id/name/kind와 같은 칩·색 선언은 제외하고 주 숫자1/보조 숫자1·명시 back 우선·원 상세/수동 null을 유지했습니다. 일반 면과 관측순서가 확인된 더미 대표가 같은 selector를 씁니다.

`compactFaceForPiece`/`compactFaceContent`의 기존 인자와 `identityText`는 유지하고 `identityChip?:FaceRow`를 추가했습니다. `unknowns`는 원 부족 목록, `unknownBadges`는 중복 이름 미상을 뺀 표시 목록입니다. `CompactFaceContext`는 componentId/componentNames만이며 peers·분포 선택은 제거했습니다. `compactFaceContexts`는 기존 호출자를 위한 metadata 어댑터만 남깁니다. 본인 GameBoardRecord의 회원 값 집계도 제거했습니다. Sol2의 scene/GameEssentials 제거와 Astra의 CompactName 파일은 별도 소유입니다.

일반 면과 더미 이름은 실제 named export `CompactName`을 소비합니다. 기존 data/aria/title·숫자 주값 태그를 유지하고, 본인 CSS의 이름 anywhere를 normal로 변경했습니다. 단어별 span·최소10px fit/두 줄·ellipsis 구현은 Astra 소유 컴포넌트를 재사용합니다. UI 자체 값/역할/회원/축 추론은 없으며 shared/server/profile/원값/receipt/ID/저장 계약 수정0입니다.

검사:

- `npx tsx --test tests/compact-identity.test.ts tests/visible-piece-face.test.ts tests/rule-values-ui.test.ts tests/minimal-interaction-ui.test.ts tests/structure-followup-ui.test.ts` → **33/33 PASS, exit0**. rule-values 테스트는 변경 없이 실행했습니다. 순수 selector·원문/단일 칩·동일 종류/분포 독립성·non-card·back·manual null·raw 상세·qualified ID/기존 정정/저장/JSON reopen 단언을 유지합니다. CompactName wordspan 때문에 바뀐 HTML 단언은 제목 text와 title을 직접 검사하도록 맞췄습니다.
- 이미 시작한 범위 `node node_modules/typescript/bin/tsc --noEmit -p <private>/tsconfig.scope.json` → **exit0 / 오류0**.

Private 근거: `/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/sol1/` 안 before/frozen 사본, `delta.patch`, `focused-tests.log`, `typecheck.log`, `checks.json`, `inventory.json`. Inventory SHA256 `71b6d3d4100c1081332f0c3f21770aebc8b235539e0a51e35f3db8d07dbd18dd`; 개별9파일 SHA는 해당 inventory에 있습니다. 새 유료/API/Git/배포0. 소유권을 반환합니다.
