TASK: 기술 연결자 역할로 게임 연구 결과를 실제 스캔→상황 파악→복원→저장/재개에 연결할 최소 기술 설계를 만든다.
OUTCOME: 기존 코드/자산 재사용 지도, 원인별 작은 계약과 구현 분담, 기존8종 및 변형 사례의 수용 기준을 담은 design.md/contract-draft.md. 화면을 한 줄에서 여러 줄로 바꾸는 수준에서 끝내지 않는다.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high, Normal(default). 설정 검증 후 시작.
AUTHORITY: A1 본 task/design/**만 작성, 제품 읽기 전용. 같은 코드베이스에 다른 작업자가 있으며 타인 변경을 되돌리지 않는다.
CONTEXT: PROJECT_CONTEXT.md; docs/work-sessions.md; docs/linear-layout-implementation-20261114/{README.md,contract.md}; 현재 shared/restorationProfile.ts/restorationScene.ts/sceneProjection.ts/sceneDisplay.ts/sceneLayout.ts, src/RestorationSceneView.tsx/EstimatedBoardView.tsx/GameBoardRecord.tsx/realBoards.ts, gameEssentials와 game-photo-definitions/공간정의/기존 public/game-art/real-boards. task/expert/**와 investigation/**의 결과가 생기면 근거를 참조하되 독립 코드 재사용 조사는 먼저 진행.
ALLOWED SCOPE: 게임별 의미는 profile/팩 데이터, 공통 실행/화면은 재사용하는 계약 설계. 게임 진행에 필요한 역할·묶음·칸·순서·테이블 구성의 관측/추정/수동 계층과 표시를 연결한다. 기존 사진 근거만으로 가능한 배치와 새 구조 관측이 필요한 부분을 나누고, 필요한 질문은 묶음 단위로 기존 흐름에 최소 연결한다. 현재 소스와 diff에서 이미 있는 구현을 확인하고 작은 변경 위치/테스트를 제시한다.
FORBIDDEN: 제품 편집/선행 새 renderer나 저장시스템, gameId 사진좌표 분기, 모든게임을 fallback 사진으로 보고 완료, 관측 사실·원값·칸·소유자 재작성, paid 판독/키/.keepboard/전체suite/build/Git/배포/추가 agent.
ACCEPTANCE: 사용자에게 보일 Before/After를 게임상 행동으로 제시. 게임 의미의 upstream 수집/조립과 downstream 테이블 표시까지 구체적 함수·타입·변경 책임·의존 계약을 명시하고 실제게임 흐름/원사진/변형 입력/저장·재개로 검증 가능해야 한다. 연구 보고만으로 제품 완성을 주장하지 않는다.
ESCALATE IF: 기존 계약/자산으로 불가능하면 정확한 결핍과 대안을 제시. 보통 구현 선택은 감독 확정 설계 안에서 자율 해결할 수 있도록 범위를 좁힌다.
