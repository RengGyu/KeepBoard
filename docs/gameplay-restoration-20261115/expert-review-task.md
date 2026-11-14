TASK: 동결한 게임 요구조건으로 실제 사진의 제한된 구조 대응과 구현 검토 기준을 마련한다.
OUTCOME: 기존 관측 중 사진에서 유일하게 대응 가능한 소수 실물의 역할/회원/연결/칸을 근거와 함께 기록한 bounded-cases.json/md. 최종 구현 후 같은 기준으로 의미 검토한다. 원사진 전수 정답표나 자동 판독 품질로 부르지 않는다.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high / Normal(default). actual/effective/runtime 재확인 완료.
AUTHORITY: A1 task/expert-review/** 문서·무료 probe만. 기존 expert/**는 동결 유지. 제품/기존 원자료 읽기 전용. 다른 작업자가 있으므로 타인 변경을 되돌리지 않는다.
CONTEXT: PROJECT_CONTEXT.md; docs/work-sessions.md; 본인 expert/game-semantics.md/json; implementation-decision.md. 과거4 입력 docs/real-photo-review-20261110/cases/final-pool-{04,05,06,07}/view.json 및 comparison/assets/{hanabi,azul,carcassonne,dominion}-photo.jpg. 실제 제품의 선호 답은 제공하지 않는다.
ALLOWED SCOPE: 네 게임 각각 기존 관측과 실제 사진이 유일하게 대응하는 작은 부분만 골라 실물 ID/assertion ID/원 bbox·출처를 참조하고 게임상 역할·동일 더미/타일 이웃·방향/칸의 확인 가능 여부를 구분한다. 사진 대응이 안 되면 유보하며 없는 관측/값을 생성하지 않는다. 판 전체나 전체카드 수를 채우지 않는다. 각 게임 1~2개 의미 있는 제한 사례면 충분하다. 독립 공식 요구를 우선하고 원 AI/제품 출력을 정답으로 따르지 않는다. 이 자료는 감독이 격리 앱에서 명시 정정 사례로 사용할 수 있으며 자동복원 수치에 가산하지 않는다.
FORBIDDEN: 제품/원답/기존 GT/동결expert 수정, 사진 ID/좌표를 제품 로직으로 제안, 새 모델판독/키/.keepboard/운영/전체suite-build/Git/배포/추가 agent. 모호한 역할/연결/사람/hidden count 확정 금지.
ACCEPTANCE: 사진 대응 근거와 역할 근거를 각각 명시, 확정/추론/유보 분리. 현재 응답이 놓친 실물은 별도 기록만 한다. 최종 제품 소스/화면 동결이 오면 같은 사례로 실제 semantic 표시를 검토할 수 있어야 한다.
ESCALATE IF: 현재 관측에 대응할 실물이 없거나 사진 증거가 부족하면 그 한계를 그대로 기록하고 나머지 독립 사례를 계속한다.
