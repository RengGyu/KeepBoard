# UI harness/control traversal 후속 인계

**VERIFIED: 지정 3파일 집중 1회, 14/14 PASS / exit 0.** 완료된 전체 suite의 해당 실패9건을 포함합니다. 제품 소스·기존 hook dispatcher·원자료·판정·느린 real-board-free-save-resume-api 테스트는 변경하지 않았습니다. 삭제/skip/완화한 동작 단언은 없습니다.

- `release-photo-ui`: failed job mock에 필수 `evidenceIds:['source']`가 없어 SessionWorkspace:405의 exact 실패사진 목록 전개에서 3건이 예외로 종료됐습니다. 실제 evidence ID를 mock 계약에 보완했습니다. 나머지 메모 제어 1건은 아래 이동 경로를 소비합니다. 사진저장/reader 없음/업로드/메모 dirty/legacy 원값/공개범위 단언은 유지합니다.
- `restoration-save-resave-ui`: QuickContext가 `SessionWorkspace → GameEssentials.organization → 기본 닫힌 기록 정리`로 이동했습니다. 해당 실제 ReactNode prop을 명시 탐색해 기존 onReadyToSave/textarea callback을 실행합니다. 새 callback이나 가짜 성공 stub는 만들지 않았습니다. 실제 createApp/Store/지연 mock reader HTTP의 원 saveIntent·job추가0·최신메모·완료 snapshot1·재개 dieValue0 단언 모두 통과했습니다.
- `test-photo-reading-flow`: 동일 organization 안의 reader/촬영/clipboard 제어를 탐색하도록 수정했습니다. native·photo-only의 기존 루트도 함께 검색합니다. 120팩 계약·DEV false 미노출·reader미설정 저장만·붙여넣기 업로드후job0·저장중복시작0·원 owner/epoch/evidence/target·테두리선택·원ID 편집5/저장·receipt불변·재mount job/receipt중복0 단언을 그대로 유지했습니다.

세 파일의 local `workspaceControls`는 기존 children traversal에 실제 `GameEssentials.props.organization` 하나만 포함합니다. 일반 prop 임의순회/새 UI/권한·동작 변경은 없습니다. 현재 source GameEssentials는 해당 prop을 기존 기본 닫힌 `restoration-record-organization`에 그대로 렌더합니다. 이는 합성 UI callback 및 로컬 HTTP 개발 근거이며 Chrome·실사진 인식 품질 증거가 아닙니다.

명령: `npx tsx --test tests/release-photo-ui.test.ts tests/restoration-save-resave-ui.test.ts tests/test-photo-reading-flow.test.ts`

Private evidence: `/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/gate-repair-second/`의 `before/`, `before.json`, `frozen/`, `delta.patch`, `focused-tests.log`, `checks.json`, `inventory.json`. 앞선 증거는 보존했습니다. 전체 suite/build·타입 gate는 감독 소유이며 이번 worker가 재실행하지 않았습니다. 유료/provider 호출0.

| 동결 파일 | SHA256 |
|---|---|
| tests/release-photo-ui.test.ts | 6f3b022823762875ac4c518c454fa7e9d0f0171d5be009a4430f3ead5aaf7d99 |
| tests/restoration-save-resave-ui.test.ts | e40e647c74dd1a2435ed3cccb5d96e6e9cfe5d6d7910fac741f859389ca08a96 |
| tests/test-photo-reading-flow.test.ts | 15ebcff802540706582785b371087e5ea39539a6579f3306f89b8793a8ca6835 |

Inventory SHA256: `46c6a3e2053ea1c766622a2c33c4aca71ebcb5836254cfa8be4a7f6c9678ccce`. 테스트 소유권을 반환합니다.
