# Sol2 인계 · 참조 표기/중첩/규칙 방향

**VERIFIED — 제품 소스 동결, 소유권 반환.** 추가 provider/키/사진/봉인 메모/채점 접근0, 프로필·팩·추정기하·native 모듈·src 변경0. UI 변경은 Sol1 별도 소유다.

## 실제 제품 delta

- `shared/observedReferences.ts`의 `normalizeObservedReferences`를 Terra decoder와 저장본 projection의 메모리 재해석에서 공통 소비한다. `item:N`과 exact `/items/N`은 0부터, canonical `item-N`은 1부터다. 원 expanded item 같은 index의 kind/input bbox가 decoded item과 맞아야 한다. index shift/최근접 탐색/값 비교는 하지 않는다. canonical도 mismatch는 보류한다. 같은 index·kind의 양쪽 null bbox canonical은 기존 미배치 identity만 보존하며 alias의 bbox 근거로 승격하지 않는다.
- 원 provider message와 `hostedWire.items/stateTemplate` 및 저장 receipt는 그대로 둔다. optional filling/표시만 파생한다. 저장본은 기존 template/source/owner/epoch/evidence/transform guard 통과 후 원 hosted wire를 복제해 재해석한다. 새 좌표/값/회원은 만들지 않는다. v3 wire의 templateSHA guard도 명시적으로 일치시켰다.
- `observedStructureRelations.ts`는 source-qualified strict 회원 포함만 parent로 삼는다. 같은 집합/교차/경쟁 parent는 질문으로 유보한다. 부모 `allMembers`와 원 `structure.memberRefs`를 보존하고, `members/displayMembers`는 그 노드의 direct 회원만 가진다. `parentStructureId/childStructureIds/parts`로 자식을 한 번 끼워 표시한다. singleton도 보존한다. 명시 manual 주소와 null은 우선하며 원 qualified ID 편집을 유지한다.
- `resolveObservedGridDirection`은 실제 선언된 grid의 행/열 두 후보를 기존 numeric order 규칙으로만 검사한다. 유일 만족만 `basis:rule-direction`과 선택 `lines`/실제 `displayMembers`에 반영한다. both/neither/unknown은 질문, 값과 원 grid/cell/bbox는 불변이다. 일반 row/column에 grid가 없다는 이유로 새 질문을 만들지 않는다. grid/order가 없는 실제 fixture에는 방향을 추정하지 않는다.
- `observationFirstWire.ts`는 새 명시 모드 지시문에 canonical `item-1`부터의 규약과 포함 중첩 의미만 추가한다. 동시에 새 observation-first schema의 실제 ref 필드 6종에 `^item-[1-9][0-9]*$` 패턴을 공통 적용한다. nullable 참조의 null과 structure/instance/label ID 의미는 유지한다. 기존 모드/reader identity/legacy schema/프로필은 바꾸지 않는다.

정확한 UI export는 [contract.md](../contract.md)에 있다. Sol1은 이 actual shared export를 소비하며 UI에서 참조/회원/방향을 재추론하지 않는다.

## 실제 저장 형식 무료 재생

허용된 7개 native message+request/definition/transforms를 `tests/fixtures/observed-references/`에 **byte-identical 복사**했다. 원 docs fixture는 변경하지 않았고 provenance.nativeSHA256도 그대로다. fixture에는 사진 bytes/키/봉인 메모/채점이 없다. `git check-ignore` 결과 ignore 아님(exit1)이며 worker는 stage/commit을 하지 않았다. 새 checkout의 직접 회귀는 이 추적 가능한 경로만 읽는다.

아래는 decoder 연결/표시 계수이며 실제 실물 정답수·정확도 점수가 아니다. ‘전’은 같은 source의 alias 해석 없이 기존 filling validator가 받은 구조 수이며 과거 앱 시각 정확도가 아니다.

| fixture | 원 관측 | alias 전 → 후 구조 | parent 노드 | direct 고유 표시회원 |
|---|---:|---:|---:|---:|
| case-1 | 21 | 0 → 8 | 0 | 21 |
| case-2 | 35 | 0 → 10 | 0 | 33 |
| case-3 | 42 | 16 → 16 | 4 | 40 |
| case-4 | 72 | 0 → 6 | 0 | 40 |
| case-5 | 74 | 11 → 11 | 0 | 56 |
| case-6 | 19 | 2 → 2 | 0 | 19 |
| mechanism | 20 | 4 → 4 | 0 | 20 |

모든 fixture의 grid 주장과 기존 order 선언은 0이다. 따라서 실제7의 규칙 방향 선택은 **근거 부재로 미수행**이며 새 프로필/규칙을 만들지 않았다. structure가 가리키지 않은 관측이나 모호한 회원은 구조에 임의 추가하지 않고 원 record에 남는다. alias 인덱스 형식 검증은 모델이 의도한 실물/사진 대응의 시각 인증이 아니다.

[offline-replay.json](offline-replay.json)은 fixture SHA/provenance/native 원문 pin과 원본 불변, 세부 계수를 기록한다. [replay.mts](replay.mts)는 무료 재해석 도구이며 새 호출이나 새 latency 측정이 아니다.

## 직접 검사

- 관련 회귀 **53/53 PASS** (`focused.log`); 마지막 grid 전용 경계 수정 후 직접 **14/14 PASS** (`final-focused.log`). 이전 fixture import의 중복 등록을 포함하므로 합산하지 않는다. 신규 직접 검사는8건이다. actual buildTerraGameBody schema의 ref패턴/nullable/비참조 ID 구분과 legacy/OFF 분리를 포함한다.
- 실제 격리 upload→mock analysis job→nested alias/direct singleton→수동 null/메모 수정→commit→reopen/resume **1/1 PASS** (`http.log`). 원 receipt digest/qualified ID/수동 null/메모가 보존됐다. mock reader만1회, 실제 provider0이다.
- `./node_modules/.bin/tsc --noEmit` **exit0** (`typecheck.log`). `git diff --check` PASS. 기존113 body golden을 쓰는 공간 OFF 검사도1/1 PASS(`legacy-body.log`). 전체 suite/build/Chrome은 감독 소유다.
- off-by-one/임의 path/누락 행/kind/bbox/image mismatch, canonical tamper, null bbox 경계, owner/input pin/foreign evidence, exact crop affine1회와 transform 없음, strict parent/singleton/equal/sibling crossing, legacy/manual 혼합, 방향 unique rows/columns/both/neither/unknown/no-rule/no-grid를 직접 검사했다.

실행 명령:

```sh
node --import tsx --test tests/reference-nesting.test.ts tests/state-template-instances.test.ts tests/rule-values.test.ts
node --import tsx --test tests/reference-nesting.test.ts
node --import tsx --test tests/reference-nesting-api.test.ts
./node_modules/.bin/tsc --noEmit
node --import tsx docs/reference-nesting-regrade-20261116/sol2/replay.mts
```

localhost listen만 제한된 승인을 받아 실행했으며 외부 API는 사용하지 않았다. 제품 참조·구조 연결 회귀 PASS를 사진 판독 품질 개선/전체 게임 복원 성공으로 승격하지 않는다. 실제7 재채점·최종 UI·빌드 및 PROJECT_CONTEXT 갱신은 감독이 수행한다.

## 동결

본인 제품7 + 테스트2 + fixture7 = **16파일**. inventory SHA256 `9bc243450de339ce5cfbc4cacff08c2d1056bcca895fa86f192a5aab76a85388`. [source-inventory.json](source-inventory.json)에 파일별 SHA/bytes와 검사 근거를 남겼다. source freeze 뒤 문서만 정리했으며 제품 추가 수정0이다.

감독의 최종 acceptance 후속으로 관측 우선 schema ref 패턴 6종과 actual builder 검사를 추가한 뒤 재동결했다. 최종14/14·legacy golden1/1·tsc0이며 이 후속에서도 유료0/원문변경0이다.
