# 참조·중첩·방향 · Sol2 실제 계약

기존 literal 값/ID/receipt는 덮어쓰지 않는다. 현재 decoder는 새 응답에 적용하고 저장본은 원 hostedWire를 source/pin 검증 후 메모리에서 재해석한다. 무료 재해석은 새 provider 호출이나 새 사진 판정이 아니다.

## 참조

`shared/observedReferences.ts::normalizeObservedReferences(wire, sourceItems, request, result)`는 복제한 optional stateTemplate 주장만 반환한다. canonical `item-N`은 1부터이며 `item:N`은 원 native items의 0부터 인덱스다. 해당 원 행의 kind 및 유효 input bbox가 같은 index의 decoded canonical item과 정확히 일치할 때만 연결한다. alias는 유효 bbox가 없거나 행 누락/다른 종류/다른 bbox면 그대로 남겨 validator가 보류한다. canonical item-N도 원행 kind/bbox를 대조하고 불일치는 파생 참조 unverified:item-N으로 보류한다. 기존 canonical의 원행/decoded bbox가 둘 다 null인 경우에는 같은 index·kind의 미배치 identity만 유지하며 새 alias/좌표 인증은 하지 않는다. 원 wire는 불변이다. index shift/최근접/값 추정은 없다. `/items/N`도 0부터인 exact JSON pointer만 같은 검증으로 연결한다. 그 외 임의 path/숫자 문자열은 연결하지 않는다. 원 wire는 별도 그대로 보관한다. 새 observation-first 요청 schema는 structures.memberRefs, grid.cells.observationRef, slots.observationRefs, instances.literalObservationRef, relativePlacements.observationRef/anchorObservationRef에 canonical `^item-[1-9][0-9]*$` 패턴을 공통 적용한다. nullable ref의 null은 유지하며 structure/instance/slot label ID에는 item 패턴을 적용하지 않는다. alias는 과거 원문을 무료 재해석하는 decoder 호환이며 새 요청 표준은 canonical이다.

## 중첩 view

기존 `ObservedStateStructureView`에 optional 다음을 추가한다.

- `parentStructureId?:string|null`, `childStructureIds?:string[]`
- `allMembers?:StateTemplateMember[]`: 포함관계를 포함한 검증된 live 회원
- `parts?:ObservedStructurePart[]`, `ObservedStructurePart = {kind:'member';member:StateTemplateMember}|{kind:'structure';structureId:string}`
- 기존 `members/displayMembers`는 해당 노드가 직접 그리는 회원만 가진다. 자식 회원은 자식에서 한 번만 렌더한다. `parts`는 부모의 관측 순서 안에서 child를 한 번 끼우는 순서다. UI는 `parentStructureId` 없는 root부터 순회하며 원 qualified member를 편집한다.

같은 source-qualified 참조 안에서 엄격한 회원 포함만 parent로 인정한다. 동일집합/교차/복수 최소 parent는 질문이며 경쟁 회원을 임의의 첫 노드로 배정하지 않는다. 수동 주소는 종전처럼 우선한다. 원 `structure.memberRefs`/grid는 불변이다.

## 방향

`shared/observedStructure.ts::resolveObservedGridDirection`은 확인된 격자의 행 후보/열 후보를 기존 typed order 규칙으로 검사한다. 값·회원은 바꾸지 않는다. 유일 만족 후보만 `basis:'rule-direction'`으로 선택하며 both/neither/unknown/no-rule은 명시 보류다. view의 optional `direction?:ObservedGridDirection`에는 status/chosen axis/candidate member refs를 제공한다. 선택된 lines를 실제 displayMembers 순서에도 반영한다. 원 grid 좌표는 그대로이며 UI는 선택된 축/line 라벨을 소비한다. 사진 geometry나 규칙에서 새 값을 만들지 않고 UI가 다시 판별하지 않는다. 실제 grid가 없거나 order 선언이 없는 저장 응답은 재분할하지 않는다.

본인 확인한 7개 fixture는 모두 기존 order 선언이 없다. 따라서 실제 saved 재생의 방향은 선택할 근거가 없으며, 합성 typed order/grid 회귀로만 유일 선택/양쪽/어느쪽도아님을 검사한다. profile 수정은 하지 않는다.
