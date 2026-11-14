TASK: 동결된 구현을 본인의 선행 게임 요구와 동일 제한 사진 사례로 의미 검토한다.
OUTCOME: 실제로 연결된 것/실패/유보를 구분한 final-review.md/json. 구현자가 테스트한 숫자를 재확인하는 대신 게임상 의미와 과잉 확정을 검토한다.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high / Normal(default). actual/effective/runtime 재확인 후 수행.
AUTHORITY: A1 task/expert-review/final/** 문서·무료 probe만. 제품/기존 expert·bounded-cases 동결자료는 읽기 전용. 같은 코드베이스의 타인 변경을 되돌리지 않는다.
CONTEXT: PROJECT_CONTEXT.md; docs/work-sessions.md; expert/game-semantics.md/json; expert-review/bounded-cases.md/json; implementation-decision.md; 실제 소스 Sol1 source-freeze.json·Sol2 source-inventory.json 및 각 README; supervisor/review-scenarios.json, review-manifest.json/review-structures(감독이 격리 앱에서 생성중); supervisor/screens.json·captures는 도착하면 후속 전달한다.
ALLOWED SCOPE: 동결 source의 pack cue→요청→검증→planner→기존 body/정정과 실제 source-qualified 동작을 본인 규칙 기준으로 검토한다. 원답 미상 상태와 명시 정정 가정의 결과를 분리한다. 제한 사례를 같은 기준으로 대조하고, 지도/더미/주소·공개범위·사진밖/가림·판본을 관측 사실로 과잉 승격한 경계가 있으면 정확 파일/함수/재현을 보고한다. 필요한 작은 무료 probe와 existing focused tests는 읽기/실행 가능하며 산출물은 본인final폴더만 쓴다. snapshot/source SHA를 핀해 검토 근거를 남긴다.
FORBIDDEN: 제품/기존 기준 수정·새 정답 생성, 원사진 판독결과를 모델로 새로 받기, 키/.keepboard/운영/전체suite-build/Git/배포/추가agent. 정정 사례를 자동 정확도나 사람 인증으로 부르지 않는다. 감독이 실사진 role 추론을 확인했다고 가정한 명시 정정 동작 테스트이며 독립 인간 확인은 없다.
ACCEPTANCE: 각 bounded case를 VERIFIED/FAILED/UNCLEAR/NOT_APPLICABLE로 판정하고 코드 사실·실제 화면·합성 decoder 회귀를 구분한다. 카르카손의 실제 확정 cardinal edge0 한계는 유지한다. material 결함만 구체 반례·최소수정 위치와 함께 즉시 알리고 일반 제안은 완료 차단으로 확대하지 않는다.
ESCALATE IF: 실제 캡처가 없으면 소스 검토를 먼저 하고 화면 판정은 대기. 확정할 수 없는 사진 관계는 기준을 바꾸지 말고 유보한다.
