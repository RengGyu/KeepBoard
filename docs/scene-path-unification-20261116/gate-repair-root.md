# 전수에서 확인한 표시 단언 3건

완료 전수의 12실패 중 root 소유는 state-template-ui 2건, structure-followup-ui 1건이다. 제품 파일은 수정하지 않았다.

- template의 요청된 unreadable만 `미확인`으로 표시한다. 기존 `?` 문구 기대를 고쳤다. 비요청/out-of-frame의 희미함, 빈칸 구분, 정확 slot ID, qualified callback, busy 차단, 원본 불변을 유지한다.
- compact의 색은 텍스트 제목 대신 색띠와 접근성 라벨로 보존한다. 이름 미상은 제목으로 따로 표시하고 다른 미독 1개를 배지로 둔다. 숫자 6이 배지보다 먼저, 이름/투자 미독의 aria, 정확 노랑 색값, 원본 불변을 함께 검사한다.

VERIFIED: `npx tsx --test tests/state-template-ui.test.ts tests/structure-followup-ui.test.ts` 15/15 PASS. 개발 중 확인이며 완료 근거는 최종 전체 전수 결과를 따른다. Private `root-gate-second/{before.json,before/,frozen/,checks.json,tests.log}`. 관련 SessionWorkspace/GameEssentials/GameBoardRecord/GenericPieceArt는 기준 HEAD와 SHA 동일이다.
