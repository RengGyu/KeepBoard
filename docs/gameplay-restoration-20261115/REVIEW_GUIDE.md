# 이번 변경을 읽는 짧은 순서

게임팩의 역할·구조 지식 → 선택한 촬영 범위의 요청 → 출처와 실물 ID 검증 → 근거 있는 구조만 배치 → 기존 화면·정정·저장으로 흐른다. 게임 규칙은 무엇을 물어야 하는지 알려 주지만, 사진에 없는 실제 상태를 대신 답하지 않는다.

## Must-read Diff 1 — 빠진 역할을 요청에 넣기

- File / Location: [`server/hostedObservation.ts::prepareHostedObservation`](../../../server/hostedObservation.ts#L29)
- Importance / Why: 공개 개인판은 저장 필드가 비어도 촬영할 역할은 있다.
- Before: `area.fields` 조인만 써서 아줄 개인판·도미니언 플레이/버림 역할이 누락됐다.
- After: 팩의 촬영 영역과 저장 필드를 따로 연결하고 선택 v2에 구조 요구를 전달한다.
- Failure case: 촬영 범위를 실제 역할의 확정 증거로 쓰면 오소속이 생긴다. 현재는 두 정보를 구분한다.
- Test: `tests/gameplay-role-structure.test.ts`의 역할/cue·공개/비공개 요청 검사.

## Must-read Diff 2 — 게임 의미를 배치로 바꾸기

- File / Location: [`shared/roleStructure.ts::planRoleStructure`](../../../shared/roleStructure.ts#L32), `planTileNetwork`
- Importance / Why: topology 이름만 붙여서는 화면이 바뀌지 않는다.
- Before: 대부분 bbox 사진 배열로 보냈다.
- After: 역할·출처·회원·방향을 확인한 뒤 lane / visible-pile / template-positions / tile-network로 만든다. 기존 정식·수동 배치가 우선이다.
- Failure case: 방향 없는 타일, 상충 축/순환, 외곽 없는 칸, 숨은 더미 수량은 확정할 수 없다. 현재는 미정으로 남긴다.
- Test: `tests/gameplay-role-structure.test.ts`의 그래프·frame/capacity·native 보존 회귀.

## Must-read Diff 3 — 선택한 회원만 정정하기

- File / Location: [`server/restorationState.ts::applySceneCommands`](../../../server/restorationState.ts#L23), [`src/RestorationSceneView.tsx`](../../../src/RestorationSceneView.tsx#L113)
- Importance / Why: 한 카드를 고치다가 나머지 묶음이나 지도 링크를 잃으면 저장 기록을 신뢰할 수 없다.
- Before: 역할은 전체 그룹 단위였고 명시적 부분 더미·연속 방향 정정 경로가 없었다.
- After: `selectedEntityIds`만 분리하고 pair를 추가/교체한다. 기존 링크·원값·ID를 유지하고 undo 후 파생 gap을 다시 만든다.
- Failure case: 삭제 회원·다른 출처·오래된 revision은 현재 명령 대상으로 쓸 수 없다.
- Test: `tests/gameplay-role-structure-http.test.ts`의 partial pile, selected role, directional pair 실제 PATCH→undo→저장/재개.

## 휴대폰 확인

1. 비교 사이트에서 하나비를 열어 ‘원답 그대로’와 ‘일부 정정 예시’를 번갈아 본다. 명시 선택한 카드만 역할이 바뀌는지 확인한다.
2. 도미니언의 두 윗장이 별도 더미이고, 남은 카드 총수처럼 보이지 않는지 확인한다.
3. 아줄·카르카손은 여전히 모르는 칸/지도 연결이 남는다는 안내가 실제 화면과 맞는지 확인한다.

## Development English

- role = 역할, evidence = 근거, layout = 배치, unknown = 미상, preserve = 보존
- “The role is unknown.” / “We keep the original value.” / “This is a manual correction.”
- The game pack gives structure hints. The app checks the evidence. It keeps unknown positions open.

한 가지 설명 연습: **게임 규칙을 안다고 해서 실제 타일 위치까지 확정할 수 없는 이유는 무엇인가요?** 가능하면 위 단어로 영어 두 문장으로 설명해 본다.
