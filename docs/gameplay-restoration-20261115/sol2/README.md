# Sol2 구현 인계

VERIFIED — 실제 profile→request→양 reader strict schema/decoder→receipt/assembly→live scene→역할 planner→기존 명령/저장 경로에 연결했습니다. `src`, `sceneDisplay`, `sceneLayout`은 편집하지 않았습니다. 유료 호출·키 접근·배포·커밋은 0입니다.

## 변경과 소비 계약

정확한 타입/함수는 [contract.md](contract.md)에 있습니다. `shared/roleStructure.ts`가 `planRoleStructure`, `planSceneRoleStructures`, `planTileNetwork`를 제공합니다. 결과는 기존 `SceneGroup.structure`, `SceneEntity.orientation`, partition의 `structureGaps/tileNeighbors`입니다. 원실물 선택은 기존 `entity.bindings`의 qualified `{assertionId,pieceId}`를 사용합니다.

- captureAreaIds와 저장 fieldKeys를 분리했습니다. 공개 union에 공개 개인판 역할이 포함되며 private area는 들어가지 않습니다. 승인된 8 source profile만 cue/필요차원/구조 의미를 추가했습니다. 생성 120개 중 나머지 112개는 기존 비교회귀로 불변 확인했습니다. pack/source/edition ID는 동일하며 기존 snapshot profile은 수정하지 않습니다.
- 하나비 불꽃은 실제 suit별 **표시용** lane입니다. 같은 색을 하나의 물리 더미로 합치거나 값을 채우지 않습니다. 실제 부분순서는 기존 plan을 따르고 미응답·0·false를 구분합니다.
- v2의 `regions.unit=visible-pile`은 가시 회원만 표시합니다. 경쟁 membership는 마지막 응답으로 덮지 않습니다. 이름/색/recipe만으로 더미를 만들지 않고 숨은 깊이·top을 추론하지 않습니다.
- template 셀은 유효한 역할 frame/방향과 원사진 실물 근거가 있을 때만 파생합니다. Azul pattern은 원 데이터의 용량·우측정렬·실제 slot ID를 사용합니다. 전체판 frame을 무근거로 부분판 frame으로 재해석하지 않습니다. 기존 native/manual/canonical 및 구체 adapter를 우선합니다.
- 타일 지도는 검증된 방향 관계만 풉니다. 독립 component, 충돌/cycle, 다른 source/미등록 축, 불명 방향을 구분합니다. 표시 원점만 정하며 원bbox/정식칸/값은 바꾸지 않습니다. 0°/60°/null을 보존합니다. follower는 타일로 위장하지 않습니다.
- `set-role.selectedEntityIds?`는 선택된 회원만 split 후 변경합니다. Carcassonne follower의 track 기능은 data의 검증된 component 호환으로 허용하며 원 kind/점수/owner는 유지합니다.
- `set-structure`의 partial pile도 기존 split/inverse를 사용합니다. 지도 pair는 선택한 manual pair만 upsert하고 다른 링크·원관측을 보존합니다. 수동 null축은 같은 원사진 축, 관측 null축은 미상입니다. 사진 근거 없는 기록에 사진축을 만들지 않습니다.
- 새 optional 메타데이터는 기존 restoration-state-v1 sidecar 안에만 있습니다. 기존 PATCH revision/복합 저장/idempotency/undo/commit/resume 및 snapshot closure를 재사용합니다. 삭제·범위 제외된 회원/증거/방향 proof를 복구하지 않습니다. undo의 파생 gap도 live graph에 맞춰 다시 계산합니다.

## 직접 검사

- `focused-final.log`: 관련 shared/decoder/profile/구조·기존 보존 + Sol1 실제소비 검사 **59/59 PASS**.
- `native-delta.log`: 마지막 native 우선 경계의 신규/기존 질문 검사 PASS. native 기록에 generic role 질문을 추가하지 않습니다.
- `http-final.log`: 격리 localhost 실제 HTTP **5/5 PASS**(새 구조 저장/재개/undo 3, 기존 미리보기 2). 최초 localhost EPERM은 샌드박스 밖 실행 허가 후 통과했습니다.
- 추가 기존 HTTP 보존 **8/8 PASS**는 초기 `/private/tmp/kb-gameplay-http2.log`에 있습니다. 원자 실패·동일명령/변경 payload·질문 복합 저장·판 frame·등록·공용/양편 패널 보존 포함입니다.
- `typecheck.log`: `npx tsc --noEmit` 종료 0.
- `replay.mts` → `replay-results.json`: 기존 8 입력/값/원문/ID/owner/수량/기하 포함 전체 입력 불변, provider 0. 기존 응답의 부족한 역할·지도 관계를 새 정답으로 만들지 않았습니다.

실행 명령은 로그 파일명에 대응합니다. 전체 suite/build는 실행하지 않았으며 감독 통합 범위입니다. `source-inventory.json`에 본인 변경 경로와 SHA를 기록했습니다. Sol1/root의 변경은 포함하거나 되돌리지 않았습니다.

## 미측정과 한계

새 v2 schema의 실제 provider 수용·품질·시간은 측정하지 않았습니다. 모의 응답의 파이프라인 연결과 기존 응답의 무료 재생만 확인했습니다. 선택하지 않은 기본 scene OFF, 기존 true/v1, 모델/강도/화질/한도는 유지합니다. 기존 v1/생략 요청 자체의 schema/body 호환은 직접 확인했으며 새 scene 선택에서 role 요청/cue가 보강되는 변화와 구별합니다.

옛 사진 응답에 없는 역할·더미 깊이·방향/칸·진행점은 미상/보완으로 남습니다. 하나비의 비소유자 손패 권한, 숨은 덱 내부, 판본 미확정은 이번 권한을 넓혀 해결하지 않았습니다. 새 사진 정확도나 전체 게임 복원 완료를 주장하지 않습니다.
