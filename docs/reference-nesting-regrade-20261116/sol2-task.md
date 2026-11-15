먼저 /Users/jeonggyuju/.codex/policies/WORKER_RUNTIME_RULES.md를 읽으세요. 이번 카드 권한만 적용합니다. PROJECT_CONTEXT.md, docs/observation-first-card-lanes-20261115/RESULTS.md, 현재 diff/기존 재사용점을 먼저 확인하세요. 기준commit4c57519. 다른 작업자가 함께 있으니 타인 변경을 되돌리지 말고 맞추세요. 실제 설정 gpt-6.1-sol/high/Normal 확인 완료.
TASK: 참조 표기·중첩 묶음·규칙 방향 계약/구현.
OUTCOME: item:N(0부터)과 item-N(1부터)을 item 종류/bbox 일치 때만 연결, shift/불일치 유보. 부모⊃하위 회원 중복은 포함관계, 교차/모호는 질문. 격자 줄 방향 두 후보에서 기존 order 규칙 유일 만족 방향만 선택, both/neither 질문, 값 불변.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high.
AUTHORITY: A1 공유/decoder와 직접검사.
CONTEXT: 기존 server/ai/terraGameReader,observationFirstWire와 shared/observedStructure,stateTemplateProjection 재사용. docs/reference-nesting-regrade-20261116/fixtures/*.json은 실제 저장 native message+원request/definition/transforms만이며 사진/정답/봉인메모가 없습니다. 실제 saved 형식 직접검사 필수.
ALLOWED SCOPE: server/ai 관련 decoder/wire, 필요한 shared observedStructure/stateTemplate/ruleValues 좁은 계약, tests 참조/nested/방향/mockHTTP. docs/reference-nesting-regrade-20261116/sol2, contract.md. 실제 parent/child/단일회원·방향 표시 export 계약을 먼저 제공하고 감독에게 알림. 기존 raw/receipt는 불변이며 무료 재해석 경계 설명.
FORBIDDEN: 사진/봉인노트/채점 열람, profile/gamepack/추정기하/native 수정, gameId 분기, 원값/수동null/ID/receipt 덮기, 기본값·provider/API/key/유료/배포/Git변경/추가agent. Sol1 src/root문서 편집 금지.
ACCEPTANCE: actual saved wire 회귀 + off-by-one/mismatch/source/owner/crop 반례, 중첩 포함·sibling교차·legacy/manual 혼합·direction both/neither 검사. focused/mockHTTP/범위tsc 후 정확 명령/파일SHA 동결. 감독이 actual7 재채점·빌드·Chrome 수행.
ESCALATE IF: 종류/bbox 검증 근거나 order 선언이 없으면 정확히 보고하고 추측 금지.
