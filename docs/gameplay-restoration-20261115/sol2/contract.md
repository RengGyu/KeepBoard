# Sol2 구현 계약 (2026-11-15)

기존 source/owner/epoch/실물 ID/값/receipt/수동·canonical 우선과 저장 PATCH를 재사용합니다. src/sceneDisplay/sceneLayout은 Sol1 소유입니다. 아래 타입은 shared에 순서대로 도착합니다.

## 실제 제공할 exports

- `shared/restorationProfile.ts`: RegionRecipe optional `captureAreaIds:string[]`, `restoreNeeds:StructureDimension[]`, `structure:{lanePropertyId?:string}`. source semantic 입력에 capture mapping/visible readingHints 추가. `selectSceneRecipes({profile,areas,allowedComponents})`는 검증된 촬영 영역에만 대응하며 public union에 owner_private를 추가하지 않습니다.
- `shared/roleStructure.ts`: `planRoleStructure({scene,group,recipe,assertions}) => {structure?:Claim<RoleStructure>,missing:StructureGap[]}`와 `planSceneRoleStructures(scene,{assertions})`. 결과는 `SceneGroup.structure?:Claim<RoleStructure>`, `ScenePartitionState.structureGaps?:StructureGap[]`에 연결합니다. UI는 재추론하지 않고 이 결과를 소비합니다.
- `RoleStructure` kind별 실제 shape:
  - `semantic-lanes`: `{kind,meaning:'display-only',lanes:{key:string|null,memberIds:string[]}[]}`. 값에 의한 묶음은 물리 pile/순서가 아니며 unknown lane을 보존합니다.
  - `visible-pile`: `{kind,memberIds:string[],topEntityId:string|null}`. 명시 관측/수동 회원만. 같은 색/이름만으로 생성하지 않습니다.
  - `template-positions`: `{kind,rows:number,columns:number,positions:{entityId:string,row:number,column:number,slotId:string}[],frameId:string,frameSHA:string,basis:'manual'|'estimated'}`. 기존 실제 frame과 source가 일치하는 미배치 실물만; canonical을 재작성하지 않습니다.
  - `tile-network`: `{kind,meaning:'relative-display',components:{id:string,nodes:{entityId:string,x:number,y:number,rotationDegrees:number|null}[]}[],unresolvedEntityIds:string[]}`. 독립 component는 별도 표시 원점. 방향 모순·좌표 충돌은 unresolved.
- `StructureGap={groupId,entityIds:string[],dimension:'role'|'membership'|'cell'|'partial-order'|'adjacency'|'checkpoint',evidenceIds:string[],providerRequired:boolean}`.
- `SceneEntity.orientation?:Claim<number>`는 source-qualified 관측 각도입니다. null은 미상이며 60→90 보정 없음. card upright와 실제 회전은 별개입니다.

## reader/protocol

기존 `selection.scene:true` 및 명시 v1 request/schema는 v1을 유지합니다. 추가 선택 `selection.scene:'scene-reading-v2'`로 v2 구조 요청을 명시할 수 있게 합니다(기본 scene OFF/강도 불변). Sol1은 기존 구조 판독 선택이 있을 때만 이 값을 사용할 수 있습니다. v2 capability는 exact selected recipe에서 visible-pile/tile-neighbors만 선택합니다.

v2는 기존 regions에 `unit:'area'|'visible-pile'|'unknown'`을 추가하며, tile-neighbors capability가 있을 때만 root `tileNeighbors:[{regionRef,axisObservationRef:string|null,fromObservationRef,toObservationRef,direction:'right'|'left'|'up'|'down'|null}]`을 요청합니다. v1 wire/default byte는 그대로입니다. 명시 pile은 N² pair로 만들지 않고 group.structure Claim으로 연결합니다. tile direction은 full-visible quad의 local axis를 기준으로 검증하며 원점은 표시용입니다.

## 명시 정정

기존 set-role/split/merge/set-frame 우선. 추가 SceneCommand는 하나:
`{kind:'set-structure',groupId,structure:{kind:'visible-pile',memberIds,topEntityId:null|string}|{kind:'tile-network',axisEntityId:string|null,links:{fromEntityId,toEntityId,direction:'right'|'left'|'up'|'down'}[]}}`.
UI는 실물 선택/방향 버튼으로 이 명령을 보냅니다. 소수 좌표/JSON 입력 불필요. 현재 scope/live 회원/같은 source 검증, 기존 expectedSceneRevision·compound PATCH·동일commandId 재전달·inverse/undo·snapshot closure를 재사용합니다. 기존 manual/canonical과 충돌하는 dimension을 자동 변경하지 않습니다.

## 소비 우선

native/manual/canonical/기존 구체적인 SG·LC·7W·typed-map 힌트가 우선입니다. 남은 회원에 structure를 적용하고 모든 원 ID는 정확히 한 번 선택 가능해야 합니다. 미상 역할을 프로필만으로 확정하지 않습니다. `structureGaps`를 기존 보완/메모/건너뛰기/실물 보관 동작으로 연결하며 필수 추가 승인 단계를 만들지 않습니다.

## 실제 연결 보완

`RoleStructure`, `StructureGap`, `ManualStructure`, `SceneTileNeighbor`는 `shared/restorationScene.ts`에서 export, planner는 roleStructure.ts입니다. entity ID는 scene-local이며 UI 원ID 선택은 entity.bindings의 `{assertionId,pieceId}`를 그대로 사용합니다. `group.structureLinks?:SceneTileNeighbor[]`는 수동 pair별 upsert 기록이며 원관측 partition.tileNeighbors는 유지됩니다. 같은 pair의 기존 manual만 교체하고 다른 pair는 보존합니다. partial pile은 선택된 live subset을 기존 split helper로 별도 group으로 만든 뒤 적용하고 undo는 원 membership을 복원합니다.

추가 확정: `set-role`에 `selectedEntityIds?:string[]`가 도착했습니다. 미지정은 기존 전체묶음, 지정은 live subset만 split 후 역할 변경합니다. `template-positions`에 optional `rowCapacities:number[]`, `rowAlignment: left|right`가 있으며 column은 전체 표시폭 기준, 비어 있는 칸은 생성하지 않습니다. Azul pattern은 data의 우측정렬·실제 slotIds를 소비합니다. 수동 tile `axisEntityId:null`은 동일 원사진의 normalized-original 축으로 표시하며 관측 null 축을 이 근거로 승격하지 않습니다.

V2 request의 optional `roleStructures`는 선택 recipe의 `needs`와 기존 `topology`만 전달하며 인쇄 슬롯 수와 사진 점유 개수는 구분합니다. `RegionRecipe.structure.networkComponentIds`는 지도 실물 종류 allowlist(원 literal kind 유지)입니다. tile-network의 나머지 부품은 unresolved/기존 attachment로 남깁니다. 수동 사진축은 실제 같은 원사진 근거가 없는 순수 수동 기록에는 적용하지 않습니다. 관측 frame이 여러 role에 호환되는 전체판이라면 이를 하위 영역 frame으로 오인하지 않으며, 명시 role frame 또는 기존 canonical/adapter가 우선입니다.
