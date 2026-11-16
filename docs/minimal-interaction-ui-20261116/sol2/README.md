# A 공유 질문 정책 인계

**VERIFIED — 제품 소스 동결.** `source-inventory.json`의 20개 파일(제품 11, 직접 관련 테스트 9)만 본인 delta다. `src/**`, UI 테스트, 감독 문서·PROJECT_CONTEXT는 수정하지 않았다. 타입·직접검사는 아래 기록이며 전체 build/Chrome/실사진 품질은 감독 소유다.

## 실제 변경

- `readingInteraction.ts`: 상태/표시 영향, 시스템 결정 불가, 실제 같은-scope 한 탭 답변 대상의 세 조건을 모두 요구한다. 실제 source와 알려진 actionable reason도 확인한다. 일반 편집창은 답변 대상으로 승격하지 않는다. 알려지지 않은 사유는 기본 진단이다. source/scope/답변 대상이 다른 원인을 합치지 않는다.
- `stateTemplateInteraction.ts` + `stateTemplateProjection.ts` + `observedStructure.ts`: 전체 및 각 칸/관측 구조에 런타임 `userQuestions`/`diagnostics` 배열을 제공한다. 타입은 기존 합성 view 호환을 위해 optional이다. 원 issues/값/회원/순서/geometry/receipt는 그대로다. 이미 확정한 축 이름표 불일치와 유일 rule-direction은 시스템 결정 가능으로 표시하며, 실제 순서 충돌이 있으면 input/model agreement 진단을 만들지 않는다.
- `observationGaps.ts::observationGapInteractions`: 기존 원 gap Map과 선택 정정 근거를 보존하며 미독/수량 모름은 진단으로 내린다. ‘미배정 사진 관측 17개’ 같은 실물 개수는 질문 수가 아니다.
- `rummikub.ts::rummikubRuleInteractions`: 원 native 규칙/gaps/ID/값/회원은 보존하고 조커 표현 미상 등을 진단으로 내린다. 자동 rule action도 같은 정책을 소비한다.
- `sessionReadingInteraction.ts`, `engine.ts`, `types.ts`: SessionView에 additive 두 배열을 제공한다. 기존 questions/ready/progress는 명시 입력·저장 호환용으로 유지한다. 자동 사진 확인/재촬영 actions는 userQuestions만 소비한다. 기존 명시 입력, 후보 검토, 보관·저장, 수동 정정 경로는 유지한다.
- `privacy.ts`/`rooms.ts`: 새 파생 메타도 기존 scope/PIN/보이는 assertion binding·사진 경계로 필터한다.
- B9 후속: `ObservedStateStructureView.declaredPartition?: ObservationPartition`. 저장 exact slot/semantic region 선언을 우선하고, 없으면 동일 exact pack/version/source/edition/asset/profile/template 및 단일 sourceArea/호환 component 증명을 통과한 current 영역 선언만 제공한다. 사진 요청 scope 자체는 공용 영역 증거가 아니다. 근거 없으면 undefined다.

정확한 export 시그니처와 UI 소비는 상위 `contract.md`에 기록했다. 현재 실제 기존 편집 진입점은 한 탭 답변 대상이 아니므로 관련 관측 issue는 모두 diagnostics다. 정책 자체의 positive/negative 조합은 직접 합성 검사했다.

## 직접 검사

서로 중복되는 등록/재실행 수치는 합산하지 않는다.

| 실행 | 결과 | 근거 |
|---|---|---|
| `node --import tsx --test tests/minimal-interaction-policy.test.ts tests/input-geometry-order.test.ts tests/geometry-axis-line-direction.test.ts tests/state-template.test.ts tests/reference-nesting.test.ts tests/rule-values.test.ts` | 87/87 PASS, 초기 A 구현 시점; fixture import 중복 포함 | focused-node-import.log |
| 격리 HTTP 최초 sandbox 실행 | localhost listen EPERM, 제품 실패 아님 | http-sandbox-block.log |
| 로컬 HTTP 허용 후 `node --import tsx --test tests/reference-nesting-api.test.ts tests/physical-rule-groups-api.test.ts` | 2/2 PASS | http-node-import.log |
| 감독 지정 `npx tsx --test tests/minimal-interaction-policy.test.ts tests/reference-nesting-api.test.ts tests/physical-rule-groups-api.test.ts tests/physical-rule-groups.test.ts` | 19/19 PASS, B9 metadata 직전. 당시 직접8+import6+HTTP2+native3 | final-npx.log |
| B9 후속 `npx tsx --test tests/minimal-interaction-policy.test.ts` | 최종 15/15 PASS, 직접9+import6 | metadata-npx.log |
| `./node_modules/.bin/tsc --noEmit` | 최종 exit0 | metadata-tsc.log (오류 출력 없음) |
| 본인 20파일 `git diff --check -- ...` | exit0 | 인계 실행 확인 |

직접 검사는 세 조건 전체 8조합, editor/미지정·다른 scope 대상, source 없음, 알 수 없는 reason, 원인 묶음의 scope/사진/input/epoch/target 분리, resolved 의미, ambiguous/both/neither/구조위반, 단순 미독, v1/새 모드, 수동 null, native 조커, privacy 및 선언 partition을 다룬다.

실제 mock HTTP에서 분석 후 수동 null·메모 정정→commit→reopen/resume, 원 ID/receipt/회원 보존을 확인했다. 기존 저장 native 58의 원 ID 단일 coverage, 17 파생 묶음/loose0/조커표현 gap1은 유지하고 자동 질문 action은 0이다. 원 구조에 없던 회원이나 한 탭 답을 만들어 넣지 않았다. 기존 backend 테스트는 이번 승인 정책과 충돌한 action 개수 단언만 바꾸고 원값·raw·회원·주소·저장 검사는 유지했다.

## 한계·소유권 반환

- 새 사진/봉인 메모/홀드아웃 새6/채점기 열람·재채점·provider/키 접근·유료 호출·전체 suite/build·Git 변경·배포 0.
- 고정 Azu25/SG15/Han5/Code25 전체 재생 및 실제 Chrome 화면은 감독 통합 소유이며 본인이 이번에 재측정했다고 주장하지 않는다. 기존 4자산 합성 projection/raw 보존과 native17/58은 위 직접 검사에 포함된다.
- 실제 사용자가 답할 수 있는 discrete one-tap target 없는 issue를 자동 질문으로 승격하지 않았다. 명시 편집/저장 접근은 남긴다.
- 소스 inventorySHA256: `77f8a47b8cd99391b911001635673698d45a6f510b9ede7aabb03ea04a26c51c` (정확 최종값은 source-inventory.json 참조; B9 후속을 포함).
- 제품 소유권 반환. 이후 변경이 필요하면 감독이 이 동결본과 분리해서 기록한다.
