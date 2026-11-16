TASK: A. 질문 정책을 공통 shared/질문 생성·집계 경로에 구현.
OUTCOME: 사용자는 결과만 보며 세 조건을 모두 통과한 예외만 질문. 나머지는 근거 ref를 가진 diagnostics/미확인. B는 실제 userQuestions/diagnostics view를 그대로 소비.
CAPABILITY / MODEL / EFFORT: 기존 구현솔2, gpt-6.1-sol/high, actual/effective/runtime/Normal 확인 완료.
AUTHORITY: 범위 내 무료 구현·직접 검사·격리 HTTP 허용. 외부 메시지는 root에게 결과/접점 통지만 허용.
CONTEXT: PROJECT_CONTEXT.md; docs/minimal-interaction-ui-20261116/contract.md; HEAD e61043d. 기존 stateTemplateProjection/observedStructure/observationGaps 및 planned action 경로를 재사용. 이전 원문보호/고정회귀는 유지.
ALLOWED SCOPE: shared/ 및 필요한 기존 질문 생성/집계 최소 backend 경로, 관련 신규/기존 tests, 본인 docs/minimal-interaction-ui-20261116/sol2/** 및 contract actual export 설명. 구현자는 혼자가 아니다. 타인 소유 변경을 되돌리지 않는다.
FORBIDDEN: src/CSS(UI소유), 제품 AI decoder/reader/schema/default/팩/프로필/기하 변경, 원응답/값/수동/memberRefs/receipt 쓰기, 사진/봉인 메모/홀드아웃새6/채점기 열람·수정·재채점, 유료/API키/배포/Git 변경. 새로운 판단 체계·저장 앱 금지.
ACCEPTANCE: typed contract를 먼저 구현/알림. 질문 조건은 (1)답이 상태/표시 변경 (2)시스템 증거로 결정불가 (3)사진/판으로 한 탭 답 가능, 모두만 허용. 기존편집창을 여는 것을 곧바로 답변가능으로 보지 않음. axis resolved mismatch·rule unique·input/model 일치·단순미독은 진단. ambiguous axis/both/neither 및 구조위반도 증거/실제 답변대상/3조건을 검증, 근거없는 reason 기본진단. 같은 원인 구조별 반복은 source/scope/답변대상 경계 안에서 묶음. planned action count도 동일정책. 각조건 true/false·묶음·원문불변 회귀. npx tsx --test tests/<file>.test.ts, 타입 통과. 고정회귀 Azu25/SG15/Han5/Code25/native17/58과 원저장 보호. 실제 사진정확도 주장 금지.
ESCALATE IF: 소유/계약 확대가 필수. 사용자 재질문 없이 루틴을 해결하고 root에 실제 export·근거·한계만 통지. 사용자 scope 전체가 확정돼 추가 항목을 기다리지 않는다.
