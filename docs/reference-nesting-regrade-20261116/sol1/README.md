# Sol1 · 중첩 관측 UI 동결

VERIFIED: 실제 `ObservedStateStructureView.parts`를 root부터 재귀 소비하여 기존 `GameBoardTemplateSurface`/`BoardWorkbench`에 연결했다. 부모는 직접 회원만, 하위 더미는 해당 자식 회원만 그린다. UI가 포함관계·소유·방향을 판정하거나 관측을 새로 만들지 않는다.

변경은 `src/stateTemplateView.ts`, `src/GameBoardRecord.tsx`, 새 `tests/observed-nesting-ui.test.ts` 3파일이다. 파일별 전후 SHA/크기와 inventorySHA는 `freeze.json`, 정확 delta는 `implementation.patch`에 있다. 기존 CSS/48px hitbox/96px 그림을 그대로 재사용했다.

## 실제 연결과 보존

- 부모 행의 `parts` 순서에 자식 더미를 끼운다. 하위의 하위도 같은 경로를 쓴다. 원 source-qualified ref로 자식을 찾아 다른 사진의 같은 bare structureId를 합치지 않는다. `allMembers`는 누락 안내용이며 그리기 회원으로 사용하지 않는다.
- 하위 더미는 기존 겹침 셀을 사용한다. 순서 미상도 원 회원순으로 겹쳐 보여 주고 ‘순서 확인 필요’를 유지한다. 그림은 96px, 노출 클릭 영역은 앞 회원48px/마지막96px이고 원 qualified ID가 유지된다.
- 기존 `parts` 없는 flat view는 기존 body를 유지한다. 수동 주소 우선·legacy primary 중복제외는 공유 projection 결과를 그대로 소비한다.
- 방향이 resolved인 경우 공유 `direction.axis/lines`를 기존 격자 셀의 문맥과 안내에 반영한다. 각 실물의 선언 셀은 움직이지 않는다. both/neither/unknown은 확인 안내와 기존 질문을 유지한다. UI에서 방향 후보나 규칙을 다시 계산하지 않는다.
- 격자 안 하위 무리의 앵커가 따로 주어지지 않으면 기존 직접 셀을 보존하고 하위 무리를 잔여로 표시한다. 회원 bbox로 격자 귀속을 추측하지 않으며 미확정 안내를 남긴다.

## 직접 검증

`results.json`에 정확 명령/결과를 기록했다. 관련 UI **30/30 PASS**, 새 직접 회귀 **4개**, 범위 tsc **exit0**, diff whitespace 검사 **exit0**이다. 로그는 `ui-tests.log`, `typecheck.log`다.

새 회귀는 실제 decoder→assembly→projection→기존 UI를 합성 입력으로 실행했다. 행⊃더미⊃하위더미/동일ID 다른사진/flat 호환, 6실물 버튼6개·중복0, 겹침 클릭영역, typed 방향의 유일/양쪽/어느쪽도아님/모름을 확인했다. 하위 실물 선택→기존 상세 편집→명시 null→answer 저장→JSON 재열기에서 원ID/다른 실물/legacy receipt를 보존했다.

실사진·응답fixture·홀드아웃·채점자료 열람, profile/shared/기하 변경, 유료 호출, 전체 suite/build, Git 변경·배포는 0이다. 이 합성검사는 실제 사진의 구조·방향 정확도 인증이 아니다. Chrome390×844/844×390 및 최종 빌드는 감독 검수로 남긴다. 제품 소스 동결·소유권 반환.
