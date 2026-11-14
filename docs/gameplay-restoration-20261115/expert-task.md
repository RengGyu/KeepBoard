TASK: 게임 연구자 역할로 현재 8종의 플레이 흐름·테이블 구조·재개에 필요한 관계를 조사하고 구현 가능한 의미 계약을 제시한다.
OUTCOME: 공식 근거와 원사진을 바탕으로 게임별 영역/역할/칸/더미/순서/공개범위, 반드시 보존할 관계와 유보 조건, 공통 구조 재사용 및 수용 사례를 담은 game-semantics.md와 간결한 구조화 JSON. 코드의 현재 출력에 규칙을 맞추지 않는다.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high, Normal(default). 실제 설정 검증 후 시작.
AUTHORITY: A1 본 task/expert/** 문서·무료 분석만 작성. 제품/기존 평가 읽기 전용. 같은 코드베이스에 다른 작업자가 있다. 타인 변경을 되돌리지 않는다.
CONTEXT: PROJECT_CONTEXT.md; docs/work-sessions.md; docs/research/game-specs-120/games, 현재 gamepacks/restoration-profiles/source와 game-photo-definitions 및 public/game-art/real-boards 자산. 게임은 rummikub/hanabi/azul/carcassonne/dominion/sagrada/lost-cities/seven-wonders. 원사진은 docs/linear-layout-implementation-20261114/comparison/assets/{gameId}-photo.jpg. 먼저 규칙·게임 흐름의 필요 조건을 독립 정리한 뒤 사진을 직접 열어 관찰 가능한 관계/모호한 관계를 구분한다. 기존 AI 응답·제품 화면은 게임 요구사항의 정답으로 쓰지 않는다.
ALLOWED SCOPE: 전문가 조사+현 보유 규칙의 실제 근거 확인. 니치 게임 규칙은 공식 출판사/원저자 rulebook/공식 자료로 웹 검증하고 정확 URL/판본/페이지 기록. 각 게임의 실제 플레이 구조와 모델이 알아야 할 구역 힌트, 사진에서 확인 가능한 기준, 규칙만으로 확정할 수 없는 것, 저장/재개에 필요한 구조를 연결한다. 원문 대량 복제 없이 요약. 새로운 사진·변환된 사진에 적용할 일반 조건을 제안한다.
FORBIDDEN: 제품/원사진/기존 GT 수정, 새 모델 판독·키/.keepboard 접근, 새 120종 수작업 확장, 운영/Git/배포, 추가 agent. 규칙상 가능함을 실제 관측 사실/사람 소유/정식 칸으로 강제하거나 숨은 수량을 채우지 않는다.
ACCEPTANCE: 사진처럼만 늘어놓는 방식과 게임 재개 가능한 구조의 차이를 게임별로 설명. 공식 근거·실사진 직접 관찰·추론·미확정을 구분하고 실제 게임 구조를 검증할 사례를 제시한다. 고정 사진 ID/좌표/현재 개수에 맞춘 답 금지. 연구 완료 후 제품 구현을 게임 지식 관점에서 검토할 수 있는 기준을 인계한다.
ESCALATE IF: 판본/규칙 자료가 서로 다르면 정확한 충돌만 보고, 다른 독립 조사는 계속. 유료 호출·사람 확인이 반드시 필요한 관찰은 이유와 최소 입력을 구분한다.
