# Sol1 게임 의미 작업면 연결

VERIFIED: source freeze 완료. 제품 7파일과 직접 UI test 1파일 변경. 기존 dirty preimage를 보존했고, 정확 delta와 파일 SHA는 [delta.patch](delta.patch), [source-freeze.json](source-freeze.json)에 기록했다. backend/shared semantic/profile은 편집하지 않았다.

| 실제 진입 | 전후 동작 / 연결 |
| --- | --- |
| 전체판 → 묶음 고치기 → 역할 | 미확정 사진배열에서 exact 역할을 명시하면 actual shared planner의 의미별 줄/칸/지도/더미를 기존 body로 표시. 물리 순서와 의미별 펼침을 구별하며 순서 근거와 원ID는 보존. 회원 체크 시 후보 호환 검사·set-role.selectedEntityIds 모두 그 subset에만 적용한다. |
| 회원 체크 → 같은 가시 더미 | set-structure 1개. 실제 서버의 subset split과 inverse를 소비한다. 비선택 실물은 남고, 같은색/이름의 별개 더미를 합치거나 숨은 수량을 채우지 않는다. |
| 타일 두 개 선택 → 원사진 기준 방향 | axisEntityId:null과 명시한 pair 1개만 전송. 실제 서버 pair upsert/planner 결과를 기존 CarcassonneLayoutPreview body로 표시한다. A→B 뒤 B→C 연결, 다른 pair 보존, 동일 pair 교체, undo/JSON 재열기를 검사했다. 관측 null축은 수동 사진축과 구별된다. |
| 칸 역할 → 원사진 네 모서리 | 기존 EstimatedFrameEditor를 재사용한다. 관측판 엔티티가 없어도 확정된 grid/행별 capacity 역할은 그 **역할 영역**의 외곽을 지정할 수 있다. 새 판 엔티티는 만들지 않는다. window의 기존 4×5 안내는 유지. planner rowCapacities/rowAlignment를 그대로 받아 없는 칸은 그리지 않고 칸 밖 실물은 별도로 남긴다. |
| 이어서 확인할 묶음 | actual structureGaps를 역할/회원/칸/순서/인접/진행점으로 표시. 원사진·기존 정정·메모·field 단위 skip·실물 보관 경로를 재사용한다. 필수 질문/자동 판독/수동 답 생성 없음. |
| 사진 읽기 → 읽기 설정 | 기존 관계 읽기를 켠 뒤 ‘가시 더미·타일 연결 포함’을 명시 선택하면 actual SessionWorkspace reader가 scene:'scene-reading-v2'를 보낸다. OFF는 scene 생략, 기존 v1은 true 유지. 설정 변경만으로 판독하지 않으며 모델/강도는 변경하지 않았다. |

주화면 문구는 색별/읽힌 값별 모아보기·확인한 외곽 기준 배치·같은 더미·상대 지도로 정리했다. 요청영역과 확정역할이 같다고 확인되지 않은 display-region은 기존 영역 이름을 `촬영 범위`로 한정해 표시하며, 같은 판의 A/B 등 기존 구역 문맥은 유지한다.

`resolveSceneDisplay`는 selected group.structure만 소비한다. native/manual/canonical/기존 구체적 SG·LC·7W/typed-map이 우선이며 미해결 회원은 기존 관계/원사진/목록에 남긴다. 신규 구조는 기존 EstimatedGroupBody와 지도 body의 입력으로만 전달한다. 지도 좌표는 readout.gridX/Y로 쓰지 않으며, 기존 최대 범위를 넘는 지도는 회원을 소비하지 않고 원사진/목록을 유지한다. 회전 60°·0°·모름을 보존하고 표시하며 90° 보정은 없다. 실제 raw/property/owner/geometry/관측 ID는 변경하지 않는다.

## 직접 검사

- `node --import tsx --test tests/gameplay-structure-ui.test.ts tests/restoration-scene-ui.test.ts tests/scene-display.test.ts tests/lightweight-reader-ui.test.ts tests/scene-visible-stack.test.ts tests/structure-followup-ui.test.ts tests/estimated-board-ui.test.ts` — **86/86 PASS**, 실패/skip 0. [focused-final.log](focused-final.log)
- `./node_modules/.bin/tsc --noEmit -p docs/gameplay-restoration-20261115/sol1/tsconfig.json` — **exit 0**. [typecheck-final.log](typecheck-final.log)

직접 actual component event→revision-qualified command→applySceneCommands→projector→기존 body를 검사했다. 원 binding으로 값 정정에 진입하고 dirty answers+scene command를 기존 한 PATCH로 보내는 회귀, readonly/부착/same-bare-ID/부분순서/관측부족/기존 pan·jump·focus 회귀도 포함한다. 발견한 partial-pile undo의 stale structureGaps는 Sol2에 전달되어 backend 교정 뒤 같은 검사로 GREEN을 확인했다.

## 판정 한계

신규 v2 pile/map와 template UI 검사는 저장 관측 위의 **합성 구조 입력**이다. 실제 새 사진에서 모델이 올바른 역할/연결/칸을 읽었다는 증거로 부르지 않는다. 저장본은 메모리 JSON 재열기·actual 명령 적용까지 Sol1이 검사했으며 HTTP commit/resume은 Sol2/감독 영역이다. 실사진 의미 정확도, 390px/가로 실제 브라우저, 전수 suite/build는 감독 인수 항목이다. 유료 호출·Git·배포·Site 조작은 0회다. 새 품질·범용성 향상을 주장하지 않는다.
