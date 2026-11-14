TASK: 문제 조사자 역할로 현재 복원이 게임 플레이 구조가 아니라 읽힌 목록/사진 배열에 머무는 실제 원인을 재현한다.
OUTCOME: 실제 실패의 게임상 의미→현재 코드 경로→끊긴 입력/계약→최소 해결 위치를 담은 findings.md 및 작고 실행 가능한 무료 probe. 데이터 부족과 전달/설계 결함을 분리한다.
CAPABILITY / MODEL / EFFORT: C3 / gpt-6.1-sol / high, Normal(default). 현재 actual/effective/runtime 설정 확인 완료.
AUTHORITY: A1 본 task/investigation/**만 작성; 제품은 읽기 전용. 다른 작업자가 있는 공유 코드베이스이며 타인 변경을 되돌리지 않는다.
CONTEXT: PROJECT_CONTEXT.md; docs/work-sessions.md; docs/linear-layout-implementation-20261114/{README.md,contract.md,comparison/README.md}; shared/restorationProfile.ts, sceneProjection.ts, sceneDisplay.ts, sceneLayout.ts, src/RestorationSceneView.tsx, server/ai 및 sceneReading, 기존 8종 응답은 docs/real-photo-review-20261110/cases/final-pool-{01,04,05,06,07}/view.json 와 docs/pro-review-20261113/data/cases/*-baseline.json. 원사진은 현재 comparison/assets. 전문가는 task/expert/**에서 별도 게임 근거를 만든다.
ALLOWED SCOPE: 실제 현재 입력→게임 의미→프로젝션→display→기존 body를 추적. 대표적으로 역할/판 내부 칸/관계/테이블 구성이 왜 소비되지 않거나 생성되지 않는지 게임별 공통 원인으로 재현한다. 인식 요청에 필요한 게임 문맥/구조가 있는지도 확인한다. 구현 가능한 shared/profile/reader 연결 위치와 저장 호환 범위를 제시한다.
FORBIDDEN: 제품 source/기존 자료 변경, 새 paid 판독/키/.keepboard, 새 renderer/게임별 bbox 상수, 120종 확장, 전체suite/build/Git/배포/추가 agent. 관측 수 증가를 게임 배치 개선으로 보고하지 않는다.
ACCEPTANCE: 최소한 실제 저장 입력을 이용한 핵심 실패 재현과 수정될 행동의 검증 방법. 읽기 부족/게임 의미 부족/전달 단절/표시 설계 중 책임을 구분. 모르는 정보만 나열하며 종료하지 말고 현 입력과 보유 팩으로 가능한 제품 해결을 제시한다. 원값/ID/owner/canonical·수동 정정/저장 경계를 보존한다.
ESCALATE IF: 새 비용이나 범위밖 권한이 꼭 필요하면 정확한 입력/작업만 보고, 다른 조사는 계속.
