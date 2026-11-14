# 게임 진행 복원 기술 연결안

2026-11-15 · **RECOMMENDATION / 조사·설계 초안. 제품 변경 아님.**

현재 코드와 기존 C1–C6 인계를 읽었다. `baseline.json`의 제품 기준과 기존 후속 delta를 재사용하며 Git 명령으로 dirty 상태를 변경하거나 조회하지 않았다. 제품/원사진/원응답·기존 기준표는 수정하지 않았다. 이번 직접 실행은 현재 팩·정의·프로필의 **메타데이터 함수 호출**뿐이다. 공식 규칙·사진의 게임상 해석은 연구자의 `../expert/{rules-first.md,game-semantics.md}`에 보고된 독립 조사 근거이며, 연결자가 독립 공식 판본/사진 판정을 완료했다는 뜻이 아니다. 조사자의 `../investigation/probe-results.json`도 아래에 대조했다. 감독은 각자의 독립 근거를 합쳐 구현 계약을 확정한다.

## 1. 먼저 해결할 실제 단절

**VERIFIED:** `server/hostedObservation.ts::prepareHostedObservation`은 허용 scene recipe를 `recipe.fieldKeys ∩ PhotoDefinition.area.fields`로 선택한다. 그러나 공개로 보이는 개인판 영역은 소유자를 지정하지 않아 `area.fields=[]`일 수 있다. 이 빈 배열은 저장 목적지 제한이지, 보이는 역할을 읽지 말라는 뜻이 아니다.

`code-evidence.json`은 `withRestoration → photoDefinition → publicSceneTarget/readingAreas → compileObservationTask/compileRestorationProfile`을 실제 호출하고 현 `prepareHostedObservation`의 recipe 필터식을 그대로 대조했다. 모델·사진·키 접근은 없다.

| 게임 | 현재 scene 역할 허용 | 허용 공개 영역에 존재하나 필터에서 빠지는 역할 |
|---|---|---|
| 루미큐브 | table | 없음 |
| 하나비 | fireworks/discard/tokens | 없음 |
| 아줄 | offer/box-lid | pattern/wall/floor |
| 카르카손 | map/track | supply |
| 도미니언 | supply | play/discard |
| 사그라다 | draft/round-track/tools | window |
| 로스트 시티 | discard | expeditions |
| 세븐 원더스 | 없음 | city/wonder-area |

수정 방향은 **명시 capture-area↔recipe 대응으로 요청 역할을 선택**하는 것이다. `__photo.public`의 원 저장 위치·owner는 그대로 둔다. 관측판 묶음은 사람 소유와 분리한다. 영역 이름 일치나 field 교집합은 구판 대응을 설명하는 자료이며, 새 계약은 compiler가 실제 원 area ID를 보존해야 한다. private 영역을 공개 union에 넣지 않는다.

다른 **VERIFIED** 단절:

1. `compileRestorationProfile`의 `readingHints`는 역할 라벨/구성물 이름 위주로 생성된다. 원 source의 semantic 입력은 topology 등만 소비하며, 상세 visible cue를 넣을 명시 입력이 없다. 줄·더미·가변 지도라는 게임 의미를 전송하는 데 부족하다.
2. `sceneWireSchema`/`decodeSceneReading` v1은 region/board/frame/overlap/tuck/attachment/precedes를 표현한다. `same-visible-stack`은 공간 protocol에는 있지만 scene enum에는 없다. **더미를 받아 표시하는 기능은 이미 있고**, 일반 scene 판독에서 그 근거를 생산할 작은 연결이 없다.
3. `SceneReadingResultV1.regions`는 같은 구역 membership을 보존하지만, 한 공급 구역인지 한 실제 더미인지 타입이 없다. `topology=pile-collection`만으로 구역 전체를 한 더미로 만들면 안 된다.
4. `carcassonneLayout`은 유효한 기존 `readout.gridX/gridY`만 지도에 그린다. 이 둘은 `CARCASSONNE_DEFINITION`의 **manual 속성**이다. 사진용 literal decoder에서 자동값으로 써 넣어 해결하면 계약 위반이다. 연결/방향 근거가 있으면 별도 파생 표시 좌표가 필요하다.
5. `sceneContextActions`는 anchor가 none이 아닌 구역을 주로 ‘기준판·역할’ 확인으로 안내한다. 물리 판이 원래 필요 없는 더미/공용 펼침과, 정말 판 frame이 빠진 창문을 구분하는 재개 요구 계약이 필요하다.
6. `SceneLayout`은 영역 사이 상대배치와 충돌 유보를 이미 처리한다. 여기서 카드 역할/더미/지도 관계를 새로 추론하면 계층이 뒤섞인다. upstream 의미/근거를 먼저 만들고 그 결과만 화면에 전달한다.

### 독립 조사/게임 요구와의 교차 확인

**VERIFIED · 전달 결과를 읽어 대조:** 조사자의 실제 saved-input probe는 Hanabi35/Azul22/Carcassonne43/Dominion49가 역할 미상·photo-rows이며, 과거 요청에 scene/spatial이 없음을 구분했다. 새 metadata 요청의 role 누락은 위 표와 일치한다. ‘수동으로 fireworks 역할을 고른 기존 두 카드’도 photo-rows로 남는 반례는 **요청 개선 A만으로 부족하고 downstream B가 필요함**을 뒷받침한다. Dominion의 supply 역할만 고른 두 카드도 실제 더미 회원 증거가 아니므로 강제로 하나의 pile로 만들지는 않는다. `rotation-transfer` 반례는 새 optional 60° claim이 원응답에는 남지만 scene에는 box만 남는 전달 단절이며 아래 계약에 포함한다. 조사자의 probe를 여기서 재실행하거나 입력을 수정하지 않았다.

**REPORTED · 게임 연구 결과 반영:** Hanabi hand/draw는 현 photo definition에 없고, `everyone_except_holder` 열람은 현 public/owner-private 두 분류로 대체할 수 없다. Dominion draw/빈 pile/Trash, 미플의 tile 내 feature, LC5/6색과7W A/B↔Day/Night 판본 차이는 별도 결핍이다. 현재 공개 scope를 확대해 해결하지 않는다. 제한 열람/숨은 상태는 기존 실물 보존으로 유지하고 필요한 새 권한/정의 확장은 다음 명시 범위로 제시한다. ‘8종 모든 재개 정보가 디지털로 완료’라고 쓰지 않는다.

**수치 구분:** 조사자의 Sagrada control은 원42관측 외에 공간 판 entity를 포함해43일 수 있다. semantic anchor entity 수와 원 physical observation 수를 합쳐 정확도·보존 분모로 쓰지 않는다. 기존 baseline408과 실제 source mapping의 원 관측 분모를 따로 유지한다.

## 2. 현재 재사용 지도

| 계층 | 현재 함수·파일 | 유지할 것 / 좁은 변경 접점 |
|---|---|---|
| 게임 의미 원자료 | `gamepacks/restoration-profiles/source/*.json`, `RuntimeFieldBinding`/runtime.resume, `generateRestorationProfiles` | 공식 근거를 source 데이터에 기록. 8종의 역할·구조·재개 필요만 보강; 120종 새 수작업이나 사진 좌표표 금지 |
| exact profile | `compileRestorationProfile`, `compatibleRestorationProfile`, `catalog.withRestorationProfile` | source/edition/profileSHA pin, 구판 fallback 유지. capture-area mapping/visible cues/재개 필요를 데이터로 compile |
| 스캔 범위 | `publicSceneTarget`, `readingAreas`, `compileObservationTask` | 기존 공개/개인·epoch·허용 속성/앞뒷면 판정 유지. photo-visible과 owner를 분리 |
| 요청/응답 | `prepareHostedObservation`, `sceneWireSchema`, `sceneInstructions`, `decodeSceneReading`, `attachSpatialReading` | 기존 선택된 reader/모델·limit·retry 정책 유지. 역할 누락 복구 → 버전 있는 최소 구조 표현 순서 |
| literal 조립·보존 | `assembleObservations`, `storedSpatialFor`, 기존 scan/fusion | 원행/unknown/null/0/false/physicalUnit와 componentRefs 유지. 새 scene은 receipt에 보존하며 field/소유권을 자동 이동하지 않음 |
| scope 관계 조립 | `collectSceneContexts`, `spatialSceneRelations`, `projectRestorationScene` | source-qualified live join과 폐기/경쟁 유보 재사용. visible region/실제 판/관계/추정/수동을 Claim으로 구분 |
| 추정·부분순서 | `estimateBoardStructure`, `resolveScenePresentation`, `partialStructureOrder`, `reconcileSceneSelections` | 기존 SG/LC/7W·수동 frame/qualified anchor 유지. 신규 공통 의미 파생은 gameId 분기 대신 exact recipe/topology와 검증된 입력으로 제한 |
| 실제 그림 | `resolveSceneDisplay → RestorationSceneView`, `GameBoardRecord`, `EstimatedGroupBody`, `PhotoLayoutBoard`, `CarcassonneLayoutPreview` | native/manual/canonical/map/order 우선. 사진 줄은 잔여 보존. typed group/grid/map adapter만 좁게 연결하고 renderer 신설 안 함 |
| 기존 정정 | `GameEssentials.selectScenePiece/dispatchScene`, `SceneGroupControls`, 기존 field editor/`EstimatedFrameEditor` | 원 binding 선택, 일부 선택→split/역할/판/frame, compound PATCH/CAS/undo 유지. 소수 좌표/JSON 입력 요구 없음 |
| 저장·재개 | `refreshRestorationState`, `applySceneCommands`, `snapshotRestoration`, `resumeRestoration`, `sceneBundleDigest` | 같은 세션/스냅샷 사용. 관측·수동결정·보관 연결을 닫힌 scope로 저장; 열기 자동저장 없음 |

## 3. 공통 계층과 수용 행동

**관측:** 실제 visible instance, 앞면 값/모름, source bbox/quad, 실제로 보이는 역할/동일 더미/부착/상대 순서. **추정:** 이 근거와 exact recipe에 따른 표시상 묶음/격자/상대 지도. **수동:** 기존 UI에서 사용자가 지정한 역할·회원·판·frame/자리. 세 가지를 합쳐 provider 관측으로 재기록하지 않는다. 게임 규칙은 적용 가능한 구조와 질문을 정하며 미관측 실물/값을 채우지 않는다.

| 게임 | 현재 Before | 권장 After와 게임상 수용 행동 | 현재 답만으로 확정할 수 없는 것 |
|---|---|---|---|
| 루미큐브 | native 타일·사진 줄은 있지만 사진 줄이 meld 증거는 아님 | 기존 native group/loose와 개인 rack를 유지. 명시 묶음/부분순서가 있으면 그 묶음 경계에서 타일 하나를 고치고 같은 순서로 재개 | 숫자 연속성만으로 meld/조커 대체값/낸 사람 생성 금지. 이 단계에서 native schema 교체하지 않음 |
| 하나비 | fireworks/discard/card 관측이 사진 줄에 섞일 수 있음 | 확인된 공용 fireworks만 색별 펼침으로, discard와 숨은 draw·개인 hand는 다른 문맥. 숫자 모름 카드는 해당 관측 그대로 선택 | 현재 색/숫자만으로 구역 결정·불꽃에 빠진 수 채움·다른 사람 손패 공개 금지. 힌트/차례는 기존 보존·질문 경로 |
| 아줄 | 개인판 pattern/wall/floor 역할이 scene 요청에서 빠짐 | 보이는 개인판 인스턴스별 패턴 줄/벽/바닥 + 공장별/중앙 선택집합. 타일 한 칸 정정 후 같은 판/영역으로 재열기 | 외곽·방향/slot 근거가 없으면 타일 값 보존+판 단위 보완. 인쇄 무늬를 실물 점유로 세지 않음 |
| 카르카손 | 원 bbox 사진 줄; manual gridX/Y가 있어야 현재 지도 | 관측된 방향 인접관계의 일관된 연결 성분만 기존 지도로, 미플은 검증된 타일/지형에만 부착. 떨어진 타일은 별도 유지 | 타일 그림을 보고 연결/회전/지형 귀속을 규칙상 유일하다고 강제하지 않음. 없는 지형ID/지도 좌표는 미확정 |
| 도미니언 | 관측행이 공급 더미·개인 play/discard와 분리되지 않음 | 실제 pile 경계/역할이 확인된 회원만 한 더미로. 같은 이름의 독립 더미는 독립. 카드 값/가시 top와 group의 총수 미상을 함께 보존 | 49관측=49더미 금지. 빈 supply pile/숨은 draw 순서/턴 자원을 재고 추론으로 생성하지 않음 |
| 사그라다 | 기존18 canonical칸은 유지되나 window 역할 요청 누락 | 기존 정식 칸 최우선. 같은 창문 frame의 미배치 주사위만 파생 셀로, draft/회차별 round-track/tools·favor는 별도. 판 한 번 정정 후 셀/값 재개 | 4×5 바깥/방향 근거가 없으면 셀 미확정. 인쇄 제한무늬 미식별 상태를 새 패턴으로 복원하지 않음 |
| 로스트 시티 | 기존 중앙/A/B·색줄 추정, 새 scene은 discard만 허용 | 같은 실판의 양편과 중앙을 구분한 채 각 편 색줄·겹친 카드 부분순서. 투자/숫자의 원값과 실제 순서 충돌은 정정 진입 | A/B는 사람 이름 아님. 숫자 정렬을 실제 플레이 순서/더미 top으로 위장하지 않음 |
| 세븐 원더스 | 새 scene의 city/wonder-area 역할이 모두 제외됨 | 관측 Wonder별 city/coins/military/stages 묶음. 판소속 선택은 known-role만 함께 연결. 이름 미상 판도 사진 문맥으로 구분 | 판 없는 독립 묶음을 가까운 판으로 강제 연결하지 않음. 카드색 배치는 건설 시간순/이웃 고리의 관측이 아님 |

위는 전문가 규칙 우선 메모를 이용한 **수용 시나리오 제안**이다. 현재 8사진에서 자동 배치가 이미 성공한다는 보고가 아니다. 기존8종 408표시는 관측 보존 분모이며 게임 구조 정답 분모가 아니다.

## 4. 최소 구현 순서와 단일 소유 경계

**A — 즉시 가능한 역할 요청/데이터 연결 (서버·shared·팩 담당)**

`selectSceneRecipes`를 순수 helper로 추출하고 명시 captureAreaIds로 필터링한다. source semantic visible cue를 기존 readingHints 타입으로 compile한다. 공개로 보이는 개인판 역할이 요청에 들어가도 assertion.ownerId/저장 field/비공개 접근은 불변임을 직접 검사한다. hidden/private 항목은 현재 허용 범위 밖 그대로. 이 slice는 응답 schema 변경/유료 판독 없이 동결 요청 비교로 검사 가능하다.

**B — 이미 있는 근거의 게임상 조합 (shared 담당 → UI 담당)**

`planRoleStructure`(제안명)라는 작은 순수 단계가 exact recipe+선택된 Claim+live refs를 받아 role별 기존 adapter 입력을 만든다. 최소 입력은 역할이 확정된 실제 group이며, role unknown은 다른 group의 값이나 family 태그로 메우지 않는다. source pin/수동/native/canonical 우선은 그대로다. profile의 의미별 property grouping/indexing은 허용 visible property ID를 참조하고 `display-only`라고 기록한다. 숫자 기준 정렬이 physicalOrder를 덮지 않는다. source group(실제 더미/회원)과 단지 의미별 색 묶음(표시)을 구별한다.

**C — 부족한 구조 생산을 작은 protocol 확장으로 (reader·shared 담당)**

v1 regions로 표현 가능한 역할/회원은 먼저 재사용한다. v2가 필요한 것은 명시 visible-pile 단위와 방향 있는 tile-neighbor뿐이다. exact requested capabilities만 켠다. 고정 칸은 기존 spatial protocol로 보내며 칸 표를 scene에 복제하지 않는다. v1/legacy/기본 OFF 요청은 그대로. 실제 콜/기본값 전환은 별도 감독 승인 없이는 하지 않는다. 옛 답에 새 구조를 생성한 것처럼 표시하지 않는다.

**D — downstream 실제 body/정정/재개 (UI 담당, backend 의존)**

`SceneGroup`의 typed structure Claim/presentation을 `resolveSceneDisplay`가 기존 body의 입력으로 변환한다. 판이 없어도 역할 확인된 더미/펼침은 실제 판 없이 표시할 수 있다. canonical은 기존 SHA/frame/slot 검증만, grid/frame 추정은 표시 hint만. map의 파생 좌표는 readout.gridX/Y로 쓰지 말고 기존 지도 body에 optional validated layout로 전달한다. 부분실패 회원은 같은 화면의 원사진 잔여로 유지한다. 묶음의 필요한 결정만 기존 ‘묶음 고치기/원사진/부분 읽기’에 연결한다. 값 수정은 기존 binding→field editor, 구조 수정은 기존 sceneCommands를 사용한다.

**E — 실제로 이어할 정보/보관 (backend·UI 분리)**

`runtime.resume`/기존 Question와 새 role의 missing requirement를 합쳐 기존 `sceneContextActions`에 넣는다. 무조건 ‘판 연결’ 대신 ‘이 묶음의 역할/이 창문의 방향/이 지도 연결’처럼 결핍 종류에 맞춘다. 질문을 저장의 필수 확인으로 만들지 않고 skip/메모/실물 묶음 보존을 유지한다. 손패/덱의 가림은 디지털 복원 실패를 감추는 자동 앞면 추정 대신 기존 비공개/실물 보관으로 설명한다.

변경 책임: **Sol2 후보**=profile/reader contracts/sceneProjection/파생 planner/저장·HTTP 직접검사, **Sol1 후보**=sceneDisplay/기존 body props/UI·기존 정정 직접검사, **감독**=전문가 근거 확정/계약·소유 배정/전체검사·실사진 대조. 이는 다음 구현 분담 제안이며 이번 카드로 제품 파일 소유권을 취득하지 않는다.

## 5. 검사와 완료 판정

- 기존8답 재생: 원값/ID/unknown/physicalUnit/receipt/native/manual/canonical·scope와 snapshot 왕복 불변. 새 근거 없는 항목은 partial/photo로 남는 것이 기대값이다. 기존 suite 숫자·408표시를 구조 정확도라고 부르지 않는다.
- 변형 입력: 표 회전·좌우 배치/플레이어판 순서 변경, 같은 이름 두 더미, 같은 색 양편, 여러 판+하나 누락, group quantity null, 위에 겹친 token, 부분 crop/경계잘림, 삭제·수동 null/0/false, relation 역순·경쟁/cycle, source/owner/epoch 다름, asset pending/valid/mismatch를 직접 검사한다. 변형은 실제 관측 부족을 채우는 정답 생산이 아니다.
- 최소 synthetic 구조: role/pile/slot/edge가 실제 decoder→assembly→scope scene→display→기존 body까지 전달되어 없는 경우와 구별되어야 한다. semantic/pairwise order와 화면용 순서가 구별되고 선택은 원ID 정확히 한 번이다.
- 실제 API/저장: 격리 `createApp`의 기존 PATCH(CAS+중복 command ID)→commit→새 mount/resume→같은 binding/관계/수동 선택으로 확인한다. source 원문 불변, late result가 수동 정정/삭제를 되돌리지 않음. 새 저장시스템은 만들지 않는다.
- 실사진 수용: 전문가가 먼저 고정한 실제 역할/회원/칸/필요 순서를 실제 UI와 대조한다. 기준이 모호한 것은 분모/결과에 유보로 별기. DOM 개수, 여러 사진 줄, 모델 간 일치는 정답 대조를 대체하지 않는다.
- 실제 화면: 감독이 390×844/844×390에서 주 작업면의 값/선택/묶음정정/저장·재개를 확인. 새 구조를 충분히 생산할 모델 실험은 별도 비용·입력 동결 카드 필요. 연구·요청 설계만으로 게임 복원 완료를 주장하지 않는다.

구현 시작 조건은 도착한 전문가/조사자의 범위 결론을 감독이 통합하고 다음 compact 카드로 소유권을 배정하는 것이다. **A는 코드 근거가 명확해 선행 가능한 최소 수정**이며, B–E의 아래 계약은 확정용 초안이다. 원사진을 새로 읽어 정답 좌표를 제품에 넣을 필요는 없다.
