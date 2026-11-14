# 감독 확정 구현 경계

2026-11-15. 전문가의 공식 규칙/원사진 필요조건과 조사 probe, 기술 연결 초안을 읽고 제품 구현을 시작한다. 기본 reader/강도와 구조 판독 선택 기본값, 공개/개인 범위는 유지한다. 새 유료 호출은 이 작업 카드로 허용하지 않는다.

## 제품에서 연결할 것

1. **요청 의미:** exact capture area와 recipe를 연결해 공개로 보이는 개인판 역할 누락을 수정한다. 게임별 visible cue·서로 다른 역할·구조/재개 필요를 source profile 데이터에 두고 기존 scene 요청에 보낸다. area.fields의 저장 목적지 제한은 유지한다.
2. **역할 구조:** 순수 shared planner가 검증/수동 역할과 실제 회원·관계에 따라 의미별 펼침, 가시 더미, frame/주소가 검증된 칸, 방향 인접관계가 있는 상대 지도의 typed presentation을 만든다. 기존 native/manual/canonical·SG/LC/7W 경로가 더 구체적이면 우선한다. UI는 이 입력을 기존 body로 그린다. topology 태그만 추가하고 photo rows를 유지하는 것으로 완료하지 않는다.
3. **새 구조 생산:** 기존 선택형 scene protocol과 raw receipt 보존을 재사용한다. 명시 가시 더미와 방향 타일 이웃에 한정한 버전/능력 확장을 양 reader/schema/decoder→projection→planner→body까지 연결한다. 기존 v1·기본 OFF 요청은 호환 유지한다. rotation은 실제 관측 각도를 Claim으로 보존하며 임의 90도 보정하지 않는다.
4. **게임상 정정:** 역할 선택 후 실제 표시가 바뀌며, 실제 pile membership와 지도 관계가 부족하면 해당 결정만 기존 묶음/원사진 정정으로 보완한다. 기존 set-role/split/merge/frame/undo를 우선 재사용한다. 새 명시 구조 명령이 필요하면 하나의 additive 명령으로 scope/live refs/원자성/undo를 기존 PATCH에 통합한다. 사용자가 JSON/소수 좌표를 입력하지 않는다.
5. **재개 정보:** 부족한 차원이 역할인지, 창문/벽의 칸인지, 지도 연결인지, 진행점인지 구별해 기존 보완·건너뛰기·메모·실물 보관 흐름으로 잇는다. 물리판이 필요 없는 공급 더미에 판 연결을 강요하지 않는다.

## 관측과 판단

옛 응답의 requestArea는 역할 증거가 아니다. 역할이 미상인 회원을 전체 불꽃/전체 공급으로 자동 승격하지 않는다. 기존 자료에 없는 역할/지도/더미를 제품 정답으로 넣지 않는다. 사용자가 묶음 역할을 확인한 전후와 새 구조 decoder의 end-to-end 결과를 따로 검사한다. 값에 따른 가독 묶음·정렬은 표시용이며 물리 더미/실제 플레이 순서가 아니다. 모름·경쟁·가림·판본 차이는 보존한다.

8종은 보유 회귀 자료이며 게임 지원 범위를 임의로 8종으로 제한하는 조건이 아니다. 공통 실행기는 데이터 기반으로 적용한다. 공식 조사에서 현 scope 밖으로 드러난 하나비 본인제외 손패 권한, 숨은 덱/버림 내부, 정확 판본 미확정은 관측/권한을 날조하지 않고 한계를 기록한다.

## 소유권

- Sol2: profile source/generated/compiler·요청/scene protocol·shared scene/projection/planner·backend 명령/보존, 해당 직접/HTTP tests. `shared/sceneDisplay.ts`, `shared/sceneLayout.ts`, `src/**` 편집 금지.
- Sol1: `shared/sceneDisplay.ts`, `shared/sceneLayout.ts`의 표시 크기 연결, `src/**`의 기존 body/묶음 정정/보완 UI, 해당 직접 UI tests. shared semantic types/planner/backend/profile 편집 금지.
- 실제 export 계약은 Sol2가 `contract.md`에 먼저 기록한다. 서로 다른 파일만 병렬 수정한다. 계약 의존 대기는 독립 body/UI 조사·검사에 사용하며 임시 가짜 planner를 제품에 만들지 않는다.
- 감독: 실제 앱·원사진/의미 검토·통합 검사·Git/모바일 게시·PROJECT_CONTEXT. 전문가: 동결된 요구를 이용한 의미 검토.

## 수용

역할 선택이 실제 의미 배치로 이어지는 UI, 구조 요청/decoder/scene/body 연결, 여러 독립 동일색/동일이름 무리·관측 순서·충돌·누락·회전/이동·partial crop의 변형, 기존 값/ID/owner/receipt/native/manual/canonical 보존, PATCH→commit→reopen/resume/undo를 직접 확인한다. 관련 검사 후 감독 통합 타입·빌드/전체 suite 및 390px/가로 실제 앱을 확인한다. 새 모델 품질/새 사진 일반화/실폰 Safari는 별도 미측정으로 남는다. 구조가 없는 과거 응답을 자동으로 완성했다고 보고하지 않는다.
