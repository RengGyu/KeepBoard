# 읽을 diff 세 곳

## 1. 참조 번호와 원본 검증

**File:** `shared/observedReferences.ts`, `normalizeObservedReferences` (3행).

**Importance / Why read it:** 0부터인 `item:0`을 1부터인 `item-1`에 안전하게 연결하는 경계다.

**Before:** 원응답 참조가 canonical 문자열과 다르면 구조 전체가 유보됐다.

**After / Key point:** 같은 index의 원 kind/bbox를 확인한 뒤 복제한 구조에만 canonical ref를 넣는다. 요청 schema는 canonical 형식을 패턴으로 제한한다.

**Failure case:** 같은 종류 카드라도 bbox가 다르면 최근접 카드로 이동하지 않고 유보한다. `reference-nesting.test.ts`의 alias/canonical mismatch와 실제 7응답 회귀가 이 경계를 확인한다.

## 2. 포함 관계와 방향 후보

**File:** `shared/observedStructureRelations.ts`, `observedNesting` / `resolveObservedGridDirection`.

**Importance / Why read it:** 같은 회원이 부모와 자식에 있는 경우와 서로 교차하는 주장을 구분한다.

**Before:** 모든 반복 회원을 중복으로 보아 제외했다.

**After / Key point:** source가 같고 엄격한 부분집합일 때만 부모를 정한다. `allMembers`는 감사용, `members`는 직접 표시용이다. 방향은 실제 grid와 기존 rule이 있을 때만 후보를 비교한다.

**Failure case:** 교차·동일집합은 질문, 양쪽 방향 만족/위반도 질문이다. 사진으로 프로필이나 좌표를 보충하지 않는다.

## 3. 화면에서 한 번만 그리기

**File:** `src/stateTemplateView.ts`, `observedTemplateDisplay` (33행).

**Importance / Why read it:** parent/child를 다시 판단하지 않고 공유 `parts`를 재귀 소비한다.

**Before:** flat 구조마다 별도 작업면을 만들었다.

**After / Key point:** root의 행 안에 child 더미를 넣고 기존 48px 노출 버튼·원 qualified ID를 쓴다.

**Failure case:** 서로 다른 사진의 같은 structure ID를 합치면 안 된다. source-qualified lookup과 `observed-nesting-ui.test.ts`의 다른 source/원 ID 정정 검사가 이를 확인한다.

가장 짧은 흐름: **원 응답 참조 → index/kind/bbox 검증 → 포함 관계의 직접 회원/자식 분리 → 기존 UI → 원 ID 정정·저장**. 검증 실패는 질문으로 남는다.

기술 소유권 질문 하나: `item:0`을 검증 없이 `item-0`으로 바꾸면 어떤 실패가 생길까요? 두 번호의 시작점부터 확인해 보세요.

영어 핵심어: **reference** 참조, **index** 번호, **nesting** 중첩, **original** 원본.

짧은 업무 표현: “Please check the index.” / “Keep the original value.”

설명 연습: “The decoder checks each reference.” / “The view shows each item once.” 이 변경을 같은 난이도의 영어 두 문장으로 설명해 보세요.
