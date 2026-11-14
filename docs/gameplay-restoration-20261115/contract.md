# 실제 구현 계약 진입점

감독 확정 범위는 [implementation-decision.md](implementation-decision.md), 실제 shared 타입·export·명령의 단일 소유 문서는 [Sol2 contract](sol2/contract.md)다. design/contract-draft.md는 조사 당시 제안이며 실제 API의 대체 사양이 아니다.

구현 책임은 shared/backend/profile=Sol2, sceneDisplay/sceneLayout/src=Sol1로 분리한다. 실제 파일이 작성되기 전에는 계약을 제공 예정으로 구분하며 임시 대체 planner를 제품에 만들지 않는다. supervisor가 통합 검증 결과와 모바일 비교를 별도 기록한다.

지도 정정의 `set-structure tile-network links`는 해당 pair의 명시 수동 link를 upsert하는 입력이다. 서버가 기존 다른 pair·원관측 관계를 보존하며 UI는 derived 좌표에서 원 links를 역추론하지 않는다. 부분 `visible-pile memberIds`는 현재 live subset을 별도 그룹으로 분리해 적용하고 나머지 회원을 보존한다. 두 경우 모두 기존 원자 PATCH·undo에 포함한다. 실제 경쟁 관계는 원근거와 유보로 남긴다.

수동 방향 버튼은 **원사진 기준**으로 표기하고 `axisEntityId:null`을 보낸다. 수동/null은 같은 evidence/sourceSHA의 normalized-original 사진축이며, 관측/null(축미상)과 다르다. 반복 pair 정정이 서로 다른 타일축으로 분산되지 않게 한다. 관측 local축과 변환 근거 없이 같은 축으로 합치지 않으며 경쟁은 유보한다.

회원 선택 후 역할 정정은 기존 `set-role`의 optional `selectedEntityIds`로 선택부분만 분리·적용하며 선택없는 기존 전체그룹 동작은 유지한다. role 후보도 해당 선택 회원의 component 호환성으로 계산한다. 같은 모양의 실물이 여러 역할을 하는 경우(예: 지도/공급/점수판의 말)는 exact profile의 검증된 component 호환 데이터로 표현하며 literal component/원값을 다른 종류로 다시 쓰지 않는다. 미상 점수/owner를 채우지 않는다.
