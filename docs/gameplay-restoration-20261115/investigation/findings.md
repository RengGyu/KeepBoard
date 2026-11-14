# 문제 조사 결과: 게임 구조가 사진 배열로 남는 이유

**VERIFIED — 서로 다른 책임의 끊김 4건을 확인했습니다.** 현재 제품의 값/ID 보존과 가독 사진 배열은 작동합니다. 그러나 `게임별 구조 데이터 → 관측 계약 → 해당 구조에 맞는 표시/정정 계획`이 끝까지 연결된 것은 아닙니다. 기존 사진을 다시 판독하기만 해도 전부 해결된다는 근거는 없습니다.

제품은 읽기 전용으로 조사했습니다. 실제 저장 입력 4종과 비교 사진 4장을 직접 확인했고 기존 4종은 무료 shared 재생으로 대조했습니다. 공식 판본·규칙의 독립 검증은 별도 전문가 소유이며, 아래 게임 의미는 **직접 본 사진과 현재 팩/자산** 기준입니다. 새 정답표·정확도 판정·제품 변경은 없습니다.

## 직접 재현 요약

| 실제 저장 입력 | 현재 원관측·표시 adapter | 기존 응답에 구조 정보 | 의미상 남는 문제 |
|---|---:|---|---|
| 하나비 | cards 35 → photo-rows 35 | scene/spatial/sourceAreaId/관계 없음 | 사진에는 중앙 색별 겹침·옆쪽 카드·받침대가 구분되지만, 카드의 색·숫자만으로 불꽃/버림/패와 실제 더미 회원이 정해지지 않음 |
| 아줄 | boards 3 + tiles 19 → photo-rows 22 | 동일하게 없음 | 사진에는 인쇄 개인판과 벽의 타일·인접 원판이 보임. 색만 보존해도 패턴 줄/벽/바닥의 위치는 보존되지 않음 |
| 카르카손 | followers 34 + tiles 9 → photo-rows 43 | 동일하게 없음; gridX/Y 없음 | 사진의 타일 지도 연결과 미플의 타일·지형 부착이 목록에 없음. 이 수는 사진의 실제 전체 타일/미플 정답 수가 아님 |
| 도미니언 | cards 49 → photo-rows 49 | 동일하게 없음 | 실제 사진의 여러 겹친 카드 더미가 49개의 독립 배열로 보임. 원문에서 읽힌 printedName은6개뿐이며, 더미의 숨은 수량/동일성은 추정할 수 없음 |

35/22/43/49는 보존·경로의 수이며 정확한 배치/정답 수가 아닙니다. 원 JSON/사진 SHA·실제 속성 목록·요청 메타는 [probe-results.json](probe-results.json)에 있습니다.

비교 경계도 확인했습니다. 루미큐브는 native-record 58, LC/7W는 기존 estimated/relation adapter가 선택됩니다. Sagrada baseline은 관측 binding 외 보조 spatial board entity가 하나 더 있으므로 entity43을 원관측 수라고 부르지 않습니다. 이번 shared probe는 자산 context 없이 실행했으며, Sagrada 실제 UI의 canonical18을 재검수한 것은 아닙니다. 이미 구현된 정식/typed-map/순서/native 경로 전체가 고장났다고 판단하지 않습니다.

## F1. 허용된 공개 개인판의 역할을 새 scene 요청이 누락함

**책임: 전달 결함. 우선 수정 가능한 작은 연결.**

- 게임상 의미: 아줄의 공개 패턴/벽/바닥, 도미니언의 공개 플레이/버림 영역은 사람 신원을 몰라도 구별할 수 있는 기능적 영역입니다. 현재 정책도 해당 영역을 허용합니다.
- [server/hostedObservation.ts:29](../../../server/hostedObservation.ts:29)는 recipe를 `recipe.fieldKeys ↔ photoArea.fields`로만 고릅니다. 공개 개인 영역의 `fields=[]`는 owner 없이 개인 필드에 저장하지 않기 위한 기존 경계인데, 이 빈 연결을 “역할도 없음”으로 취급합니다.
- 현재 실제 builder의 무료 prepare 결과: Azul `allowedRoleIds=offer,box-lid`로 pattern/wall/floor 누락; Dominion은 supply만 남아 play/discard 누락; Carcassonne supply도 누락합니다. profile에는 모두 해당 recipe가 있고 public-scene policy의 areaIds에도 있습니다.
- 누락 role을 반환하는 합성 region 조각은 현재 decoder에서 `invalid-scene-region-or-role`로 보류됩니다. 사진에서 그 역할을 실제 읽었다는 주장이 아니라, **허용된 기능적 역할을 계약상 반환할 수 없는 경계**의 재현입니다. `sourceAreaId(ar)`와 spatial 주소의 별도 경로는 살아 있으므로 모든 영역 표현이 불가능하다고 확대하지 않습니다.
- **최소 해결 위치:** 같은 exact source/edition의 허용 area ID·partition·component로 recipe를 연결하고 field key는 실제 저장 목적지 검사에 계속 씁니다. owner/개인 필드를 채울 필요가 없습니다. 미배정 공개 개인 관측은 기존 PHOTO_PUBLIC에 두고 기능적 역할만 연결할 수 있습니다.
- **검증될 행동:** 해당 공개 role이 current prepare/schema/decoder에 포함되고 private hand/owner는 여전히 제외. ownerId 미배정 원관측을 저장·재개해도 임의 플레이어에게 배정하지 않음.

## F2. topology는 데이터/표식이고 게임 작업면 계획의 입력이 아님

**책임: 표시 설계와 의미 adapter 연결 미완성. 단순 값 읽기 부족만의 문제가 아님.**

- 현재 profile은 Hanabi display-grid, Azul capacities1..5/wall5×5/floor7, Carcassonne tile-network, Dominion pile-collection을 구별합니다. 이 데이터 자체를 재조사·재작성할 필요는 없습니다.
- [shared/sceneDisplay.ts:61](../../../shared/sceneDisplay.ts:61)는 topologyKind를 part에 붙이지만 [73–80줄](../../../shared/sceneDisplay.ts:73)의 adapter 선택은 native/기존 위치/typed-map/3종 추정/부분순서/bbox로 결정합니다. topology의 rows/columns/rowCapacities/unit를 배치 계획으로 소비하는 분기가 없습니다. [src/RestorationSceneView.tsx:71](../../../src/RestorationSceneView.tsx:71)는 photo-rows면 기존 PhotoLayoutBoard를 그대로 택합니다. 패널 좌표를 정하는 sceneLayout도 게임 칸 내부 배치기가 아닙니다.
- **직접 반례:** 원자료의 카드2개를 메모리에서 명시 그룹 선택하고 역할을 fireworks로 지정해도 `photo-rows + topologyKind=display-grid`입니다. 도미니언 supply도 `photo-rows + topologyKind=pile-collection`입니다. 이 역할은 사용자가 명시했다고 가정한 합성 조작이며 사진 정답 라벨이 아닙니다. 원 assertion/receipt는 불변입니다.
- **최소 해결 위치:** projector/presentation과 display 사이에 기존 recipe를 소비하는 공통 구조 계획을 연결합니다. 실제 주소·수동 위치를 우선하고, 역할·가시 회원·명시 그룹 정정이 있는 경우에만 기존 GameBoardRecord/EstimatedGroupBody/관계·더미 body에 적합한 view 입력을 만듭니다. 표시 slot/row/pile ID와 canonical 주소/실물 수를 분리하고, 그 근거 없는 물체는 해당 구조의 미배치 영역에 남깁니다. 게임 이름별 bbox 분기나 새 renderer가 해법일 필요는 없습니다.
- **현 입력으로 가능한 개선:** 수동 확정된 더미/역할의 기능적 묶음·검토 위치를 유지하며 원 카드 전부에 접근 가능하게 표시; 알려진 빈 템플릿 구조와 미배치 관측을 함께 표시. **불가능한 자동 확정:** 색만으로 아줄19개 위치 채우기, 하나비 모든 카드를 불꽃 격자에 넣기, 도미니언 아래쪽 카드 이름/총수 채우기. 사진 그대로 배열하는 것과 게임 구조 복원은 구분해야 합니다.
- **검증될 행동:** 같은 role/group 정정 뒤 사진 행이 아니라 해당 recipe 구조가 선택되고 저장·재개 후 동일하게 재현. unassigned를 숨기지 않고 전체 원 ID는 한 번씩 선택 가능. 실제 칸 주장에는 주소/수동/측정 근거가 필요.

## F3. 지도/더미에 필요한 구조 입력은 literal 속성과 별도인데 현재 요청에서 충분히 표현되지 않음

**책임: 읽기 입력 부족 + 현재 structural 계약/기존 body 사이의 연결 빈칸.**

- 과거4응답은 모두 literal-only입니다. 새로운 `scene:true` prepare에는 roleHints가 있지만 profile topology/rowCapacities/slotMeaning/unit는 scene에 포함되지 않고 Terra v7 prompt에도 그 topology kind가 없습니다. [sceneWire.ts:3](../../../server/ai/sceneWire.ts:3)의 scene 관계는 overlaps/tucked-under/attached-to/precedes뿐입니다. 현재 profile의 기본 cue도 [restorationProfile.ts:76](../../../shared/restorationProfile.ts:76)의 영역 label+component name 수준입니다.
- 단, 현재 준비에서 Hanabi/Azul/Dominion은 별도 **spatial contract가 붙습니다**. 따라서 “새 요청에는 칸 정보가 전혀 없다”는 결론은 틀립니다. Carcassonne prepare에는 spatial이 없으며, scene의 단순 region/order만으로 타일 지도 좌표/회전/타일 내부 지형 부착 전체를 표현할 수는 없습니다.
- [carcassonneDefinition.ts:6](../../../shared/readouts/carcassonneDefinition.ts:6)의 gridX/gridY/features와 attachedTo는 manual 필드입니다. 현재 reader는 이를 요구하지 않는 것이 기존 권한 계약상 정상입니다. [carcassonneLayout.ts:11](../../../shared/readouts/carcassonneLayout.ts:11)는 gridX/Y가 없으면 타일을 map에 넣지 않습니다. 원 tile9개 모두 그 좌표가 없어서 typed-map은0입니다.
- **직접 반례:** 기존 타일1개에 메모리에서 수동 gridX/Y를 넣으면 기존 typed-map adapter가 즉시 선택됩니다. 이는 렌더러 부재가 아니라 구조 입력·adapter bridge 부재의 증거이며 실제 사진 좌표를 추정해 입력한 것은 아닙니다.
- **최소 해결 위치:** exact profile에서 읽어야 하는 구조의 단위/역할 구별 cue/관계와 허용 주소를 선별해 현재 공통 prepare→scene/spatial schema에 전달합니다. 지도는 보이는 타일 quad/인접·회전·부착과 판 내부 기준을 source-qualified optional sidecar로 받고, 검증된 부분 또는 사용자가 확인한 frame/지도 좌표만 기존 map view가 소비하게 연결합니다. manual 필드를 visible 속성으로 바꾸거나 owner guard를 풀 필요는 없습니다. 자동 추정 좌표를 쓰기로 하면 원값과 분리된 estimated basis/미확정이 필요합니다.
- **더미 경계:** 기존 same-visible-stack 소비는 검증 관계가 있을 때 작동합니다. 과거 도미니언에는 그런 관계가 없고 scene-only schema는 그 관계 종류를 반환하지 못합니다. 단순 bbox 겹침/색/같은 이름을 물리 더미의 증명으로 쓰거나 group 수량을 기대 inventory로 채우면 안 됩니다. 명시 그룹 정정을 표시용 더미 입력으로 재사용하는 경로부터 무료로 확인 가능합니다.
- **검증될 행동:** mock의 source-qualified 지도/stack 근거가 기존 body까지 전달되는 종단, 모호한 타일/관계는 유보, 구조 없이 literal만 왔을 때 기존 보존 유지. 새 요청 효과·정확도는 그 이후 별도 실사진으로만 확인할 수 있습니다.

## F4. 이미 받은 개별 실물 각도가 scene 투영에서 사라짐

**책임: 전달 단절. 새 읽기 없이 코드 단위로 고칠 수 있는 경계.**

- [sceneReading.ts:18](../../../shared/sceneReading.ts:18)은 rotationDegrees와 quad:null을 유효한 조각으로 수용합니다. 그러나 [sceneProjection.ts:50](../../../shared/sceneProjection.ts:50)는 quad가 있을 때만 geometry를 추가하고 rotationDegrees를 entity/presentation에 옮기지 않습니다.
- 무료 반례에서 기존 관측 ref에 합성 각도60°, quad:null을 전달하면 decoder deferred0/receipt 각도60은 유지되지만 파생 entity에는 각도 정보가 없습니다. **60°는 실제 사진의 측정값이 아니라 계약 경계값**입니다. 원문이 유실된 것은 아니며 현재 표시 계약에서 소비되지 않는 문제입니다.
- **최소 해결 위치:** validated source-qualified geometry의 optional rotation claim을 파생 presentation까지 전달해 기존 art/body가 소비하게 합니다. board localUp/frame 방향과 개별 실물 물리 각도를 분리하며, 수동·canonical이 우선하고 60→90 반올림/원 bbox 수정은 하지 않습니다.
- **검증될 행동:** accepted 0/60/null 각도, quad 유무와 원출처·crop 매핑을 유지한 decoder→projection→기존 body 회귀. 저장/재개에서 기존 known 값/수동 각도/receipt SHA 불변.

## 구현 순서와 조사 경계

**RECOMMENDATION:** F1의 누락 role 조인과 F4의 확정된 전달 단절을 작게 닫은 뒤, 전문가가 확인한 구조 의미를 F2의 공통 recipe 소비/정정 흐름과 F3의 선택형 구조 요청에 연결합니다. 현재 원본으로 가능한 수동 확정·기존 구조 전달을 먼저 실제 제품에서 완료할 수 있습니다. 새 읽기 이전에도 “수동으로 기능적 영역/더미를 확인하면 해당 형태로 보이고 저장·재개된다”는 행동은 무료 mock/기존 데이터로 검증 가능합니다.

모든 기존 관측에 역할/소속/칸이 있었는데 화면만 버렸다고 결론내리지 않습니다. 반대로 누락된 raw를 이유로 현재 profile/수동 결정을 사진 행에만 그리는 제품 단절까지 정보 부족으로 묶지 않습니다. 새 게임 지식·판본·기대 개수는 본 조사에서 만들지 않았습니다.

실행: `node --import tsx docs/gameplay-restoration-20261115/investigation/probe.mts` → **exit0**, network/provider0. 원 입력 SHA·세션 digest 불변 assertion을 포함하며 결과는 task 폴더에만 씁니다. 기존 원자료/제품 수정·전체 suite/build·Git·배포0. 결과를 실제 사진 정확도·성능 합격이나 완료된 구현으로 해석하지 않습니다.
