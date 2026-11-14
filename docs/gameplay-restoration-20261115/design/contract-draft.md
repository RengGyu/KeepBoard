# 구현 확정용 작은 계약 초안

**RECOMMENDATION · 2026-11-15. 아래 제안 export/타입은 아직 제품에 없다.** 실제 재사용 export와 제안을 구분한다. 제품 수정·새 provider 호출 권한은 이 문서에 없다.

## A. 역할 요청/힌트: 출력 schema를 바꾸지 않는 첫 slice

현재 `PhotoDefinition.area.id`는 관측/촬영 구역, `area.fields`는 허용 저장 목적지다. `Recipe.partition=player_public`을 공개 사진에서 제외하거나 사람 owner 입력을 전제하지 않는다.

제안 additive 데이터:

```ts
// shared/restorationProfile.ts의 기존 타입에 optional 확장
interface RecipeCaptureContract {
  captureAreaIds?: string[]; // 정확 photoDefinition area IDs; compiler에서 원 areaId 보존
  restoreNeeds?: ('role'|'membership'|'cell'|'partial-order'|'adjacency'|'checkpoint')[];
  // topology는 기존 RegionRecipe.topology 그대로
}
// RestorationProfileInputs.semantic의 신규 optional 입력
// readingHints?: RestorationProfileV1['readingHints'];
// regionHints[id].captureAreaIds?/restoreNeeds? 추가
```

`captureAreaIds`는 컴파일된 binding의 실제 areaIds와 해당 definition을 대조한다. prefixed role ID를 자르거나 game-name alias 목록으로 대응하지 않는다. source semantic의 readingHints는 해당 역할의 실제 component/property/근거 범위 안에서만 채택한다. 새 capture mapping/semantic 입력은 우선 승인8종 source에만 넣어 다른116종의 생성 결과를 불필요하게 바꾸지 않는다. 공식 자료 section은 기존 SourcePointer에 기록한다. 원게임팩/photodefinition 재생성이 필요한 경우 기존 생성·revision 절차와 exact SHA 갱신을 따른다. 전체 unrelated 게임 churn 금지.

제안 pure helper:

```ts
selectSceneRecipes(input: {
  profile: RestorationProfileV1;
  areas: readonly PhotoDefinition['areas'][number][]; // readingAreas가 이미 검증한 결과
  allowedComponents: readonly string[];
}): RegionRecipe[]
```

- 명시 captureAreaIds 교집합 + component compatibility를 만족해야 한다.
- owner_private는 공개 입력에서 제외한다. 단일 owner-private task에는 그 검증된 partition만 선택한다.
- 구판 recipe에 captureAreaIds가 없으면 검증 가능한 기존 field 대응을 유지하고, 동일한 원 area ID임이 compiler 자료로 확인되는 경우만 보완한다. 빈 fields를 단순히 전 영역 허용으로 바꾸지 않는다.
- 결과는 `request.scene.allowedRoleIds/roleComponentIds/roleHints`에만 반영한다. request.scope/allowedPropertyIds/readingTarget/definitionSHA, assembly field/owner를 바꾸지 않는다.
- `prepareHostedObservation`가 호출자다. 순수 helper는 provider/파일/asset을 읽지 않는다.

**직접 검사:** current public target에서 Azul pattern/wall/floor, SG window, LC expeditions, 7W city/wonder-area가 선택되고 private hand는 제외. 같은 sourceAreaId 관측은 기존 `__photo.public`에 남고 owner null이며 receipt의 역할만 읽힌다. source/version/definition mismatch는 현재 오류를 유지한다. 결과는 `code-evidence.json`의 Before와 비교한다. 관측이 역할에 맞다는 정확도 시험은 별도다.

## B. 파생 구조와 기존 adapter 연결

제안 구조는 원 literal 값/기하와 분리하여 현재 restoration partition 안에 optional metadata로 둔다. 새 Session/별도 DB/별도 저장 단위는 만들지 않는다.

```ts
// 실제 Claim<T>/Support/EntityId는 shared/restorationScene.ts 재사용
// 제안 타입: 기존 SceneGroup에 structure?: Claim<RoleStructure> 추가
// candidate.basis = observation/manual/inference를 실제 근거대로 기록

type RoleStructure =
 | { kind:'visible-pile'; memberIds:string[]; topEntityId:string|null }
 | { kind:'semantic-lanes'; lanes:{key:string|null; memberIds:string[]}[];
     meaning:'display-only' }
 | { kind:'template-positions'; positions:{entityId:string;slotId:string}[];
     frameId:string; frameSHA:string; basis:'manual'|'estimated' }
 | { kind:'tile-network'; nodes:{entityId:string;x:number;y:number;
       rotationDegrees:number|null}[]; unresolvedEntityIds:string[];
     meaning:'relative-display'; basis:'observed-relations'|'manual' };
```

최소 후속 전달도 포함한다: 현재 `result.scene.geometry.rotationDegrees`를 버리지 않고 source-qualified `SceneEntity.orientation?: Claim<number>`(제안)으로 연결한다. null은 미상이며 quad/localUp과 각도는 다른 근거다. 카드 아트는 계속 읽는 방향으로 표시할 수 있지만 이를 실제 회전 확정으로 저장하지 않는다. 타일 network가 회전을 요구할 때만 검증된 원 orientation을 소비한다. 기존60° 반례를 decoder→scene→adapter에서 보존하되 quarter-turn으로 반올림하지 않는다.

이 union의 모든 kind를 한 번에 구현할 필요는 없지만, 게임별 body별로 다른 저장 schema를 새로 만들지 않는다. `topEntityId`는 실제 cover/top 근거가 있을 때만. group literal의 수량/속성은 group 자신에 남으며 회원 single의 속성으로 복사하지 않는다. 원 entity physicalUnit과 화면상의 더미 회원 묶음은 별개다.

제안 pure planner:

```ts
planRoleStructure(input: {
 scene: ScenePartitionState; // 이미 scope/source 검증된 live scene
 group: SceneGroup;
 recipe: RegionRecipe;
 // 필요한 exact asset context만, 가져오기는 기존 UI loader 담당
 boardContexts?: readonly SceneBoardContext[];
}): { structure?: Claim<RoleStructure>; missing: StructureGap[] }

type StructureGap = {groupId:string;entityIds:string[];
 dimension:'role'|'membership'|'cell'|'partial-order'|'adjacency'|'checkpoint';
 evidenceIds:string[]; providerRequired:boolean};
```

- 이미 있는 manual/native/canonical을 먼저 보존. 다른 source/owner/epoch/판본 사이 전파 없음.
- recipe/topology는 가능한 표시 방식이지 실제 점유/역할의 증거가 아니다. 역할 미상은 role claim conflict/unknown 그대로.
- `semantic-lanes`는 expert가 지정한 **기존 visible property ID**의 실제 관측값으로만 나눈다. unknown lane을 유지한다. 값순 정렬은 display-only이며 precedes/physical order를 덮지 않는다. 같은 색·종류만으로 동일 pile/identity를 만들지 않는다.
- template의 관측/수동 네 모서리와 exact frame/slot은 기존 `frameFromCorners`, `projectBoardPoint`, `spatialView/publicSpatialView`를 재사용한다. slot membership가 유일하지 않거나 경계에 걸린 group은 미정. 임의 전역epsilon/정답좌표를 추가하지 않는다. inferred slot을 provider canonical로 저장하지 않는다.
- tile graph는 검증된 방향 관계만 풀고, 임의 root의 (0,0)은 표시 원점이다. disconnected component를 같은 지도에 억지로 붙이지 않는다. 좌표 충돌·모순 cycle은 원관계+unresolved로 남기며 합법성 규칙으로 고치지 않는다.

변경 위치/소유:

1. shared 담당: planner와 `projectRestorationScene`/`resolveScenePresentation`의 작은 호출. `sourceDigest`에 실제 소비 구조·규약 버전 추가. `reconcileSceneSelections`가 manual 결정의 대상을 좁게 보존/유보하게 한다.
2. UI 담당: `resolveSceneDisplay`가 위 구조와 기존 part 우선순위로 dispatch. 더미는 현재 visible-stack/EstimatedGroupBody 재사용, semantic lane은 기존 GroupBody, template는 현재 GameBoardRecord/realBoards. 타일은 기존 `CarcassonneLayoutPreview`에 optional validated layout input만 추가하고 manual readout은 안 바꾼다.
3. source 속성 `gridX/gridY/features/attachedTo`가 manual인 경우 AI literal property로 쓰지 않는다. 파생 layout이 같은 원ID를 참조할 뿐이다.
4. 실제 root pan/jump/focus/선택은 현 `RestorationSceneView`, 값 편집은 기존 `GameEssentials`/`GameBoardRecord` 진입을 유지한다.

## C. 새 관측이 필요한 부분: legacy와 분리한 scene v2 후보

**v1 재사용:** region role/member/실제 boardRef/frame/부분순서/부착은 현재 decoder로 충분하다. 역할 요청 A를 먼저 고친다. 고정 canonical 주소는 현재 `request.spatial`과 기존 검증기를 쓴다. `scene:true`만으로 spatial 기능을 무조건 켜지 않는다.

v2가 필요한 두 기능만 다음 별도 구현 후보로 둔다:

```ts
// 제안; 실제 ObservationRequest.scene 타입은 아직 SceneReadingRequestV1
// scene version과 request capabilities로 strict 응답 형태를 선택한다.
capabilities: ('visible-pile'|'tile-neighbors')[];
// v2 regions: v1 필드 + unit:'area'|'visible-pile'|'unknown'
// memberObservationRefs는 기존 rows의 ref만 참조한다. 가상 item/숨은 회원 없음.
// v2 relations: 기존 enum + 'same-visible-stack'
// v2 tileNeighbors (해당 capability가 없으면 schema에도 넣지 않음):
{ regionRef:string; axisObservationRef:string|null;
  fromObservationRef:string; toObservationRef:string;
  direction:'right'|'left'|'up'|'down'|null }[]
```

- `unit=visible-pile`은 한 실제 가시 더미라는 관측이며, `area + topology=pile-collection`은 여러 더미를 담는 구역일 수 있다. 둘을 변환하지 않는다. 여러 region이 같은 실물을 경쟁 주장하면 복제/last-wins 대신 membership conflict로 보존한다.
- pair relation만 있는 구판 입력은 현재 strict complete-pair 검증으로 유보/채택한다. v2 명시 pile membership은 group-level 근거로 남겨 N²의 가짜 pair 행을 생산하지 않는다. top/bottom은 별도 cover 근거가 있을 때만, else null.
- tile의 direction은 `axisObservationRef`의 실제 visible full quad/local axis에 상대적이다. anchor/방향이 불명확하면 null이며 neighbor 존재만으로 지도 정수좌표를 내지 않는다. source crop 좌표는 기존 inverse transform을 한 번만 적용한다. 방향은 printed rotation/사람 위치와 구별한다.
- `decodeSceneReadingV2`(제안)는 allowlisted role/component/ref, 같은 image/panel/source/epoch와 capability를 검증한다. 잘못된 구조 조각은 deferred, 유효 literal은 유지한다. `collectSceneContexts`가 source-qualified live refs로 join한다.
- raw는 현재 `hostedWire.scene`, 정규화는 `receipt.result.scene`, 요청/pins은 현재 receipt에 저장한다. saved v1은 현재 decoder/의미를 유지한다. 새 v2를 legacy 응답으로 역해석하지 않는다.
- property body/허용 필수 속성·품질 설정을 축약하지 않는다. v2 실행/기본값 채택은 비용·지연·실사진 결과를 감독이 따로 확인한다. 이번 카드의 live call은 0이다.

## D. 정정·질문·저장 계약

현재 동작을 그대로 쓰는 것:

- `onSelect(LivePieceRef)` → 실제 assertion+piece field editor. `sourceKey`나 좌표 JSON을 사용자에게 입력시키지 않는다.
- `assign-board`, `set-role`, `split-group`, `merge-groups`, `set-frame`, `undo`를 `api.update({sceneCommands,answers?,expectedSceneRevision})`에 전달한다. owner 없는 실제 판은 owner가 없는 채 판 membership만 연결한다.
- 값/notes/차례·기존 질문은 기존 answers와 함께 저장. 사진 save intent/job/CAS/수동 늦은결과 보호 경로는 바꾸지 않는다.
- 보관은 `link-preservation`, 질문 skip은 `question-decision`. inputDigest는 `sceneQuestionInputDigest`만 사용하고 UI에서 새 digest를 조립하지 않는다.

정말 필요한 추가 명령만 작은 분리 후보:

```ts
// 제안: 현재 SceneCommand union에는 아직 없다.
{kind:'set-structure'; groupId:string;
 selectedEntityIds?:string[]; structure:RoleStructure}
```

이름/최종 shape는 감독 확정 사항. scope/current revision/live members/출처 검증 뒤 **manual Claim**을 기록하고 current lastCommand/inverse/undo/중복commandId 경로를 재사용한다. 기존 `structureOverride`와 충돌 시 두 우선값을 동시에 쓰지 않는다. native/manual placement가 더 구체적인 해당 dimension은 우선 보존하고, 충돌을 표시한다. 단순 role/board/frame 정정은 이 명령을 만들 필요 없이 기존 명령으로 끝낸다. 실제 UI에 더미 membership나 지도 edge 정정이 필요할 때만 추가한다.

저장 형식은 현재 `restoration-state-v1` partition의 additive optional metadata가 기본안이다. `snapshotRestoration`이 관련 refs/support의 scope closure를 검사하고, 부분삭제/재개에서 없는 객체를 복구하지 않는다. 호환 못 하는 미래 구조는 원문을 보존하며 기존 literal/사진 열기·수정은 유지한다. 이 초안으로 저장 형식 version 승격이 확정된 것은 아니다.

## E. 작은 직접 수용 검사/순서

| slice | 실제 검증 경로 | 주요 경계 |
|---|---|---|
| A 역할 selection | compile/profile→request metadata | 현재 누락 역할+public/private, 원 field/owner 보존. 새 provider 0 |
| B 의미 파생 | saved receipt→scene→planner→기존 component | 알려진 role만, 같은 값 별개실물/더미, unknown/null/0/false, per-board 반복은 실제판만 |
| C 구조 decoder | strict synthetic response→actual decoder→assembly→projection | v1 불변, 요청한 v2 capability만, 잘못된 source/ref/경계 crop/경쟁 조각 유보, raw 보존 |
| D 수정·영속 | 실제 UI callback→격리 createApp PATCH→commit→resume/새 mount | CAS false409/동일command 재전달0추가적용, 수동값·삭제·관계·private/owner 보존 |
| 화면/실사진 | 기존8종+배치변형→원사진/전문가 고정 기준 대조 | 원ID 한 번 선택, 게임상 role/회원/칸·순서 맞음과 단순 DOM 보존수 분리 |

기존 직접 검사 재사용: `restoration-scene-reading.test.ts`, `linear-scene-contract.test.ts`, `scene-visible-stack.test.ts`, `scene-display.test.ts`, `restoration-scene-ui.test.ts`, `restoration-system-http.test.ts`, `linear-scene-refresh-http.test.ts`. 새 파일은 각 변화가 기존 검사에서 다뤄지지 않을 때만. 전체 suite/build는 감독 통합 단계이며 조사자가 반복하지 않는다.

도착한 **전문가** `game-semantics.md/json` 및 **조사자** `probe-results.json`과 대조했다. 다음 확정 의존은 감독의 구현 범위/소유 배정, 7W/LC 등의 정확 판본 채택, Hanabi 역할 제한 열람처럼 현 데이터 범위를 넘는 결핍의 처리다. 지금은 public/private 허용 범위를 넓히지 않고 실제 허용된 공개 실물 구조를 우선 연결한다. 같은 source의 관측 요청·조립·표시가 모두 연결돼도 새 실사진 수용검사 전에는 전체 게임 복원 완료나 정확도 개선을 주장하지 않는다. 유료 판독 발행 권한도 없다.
