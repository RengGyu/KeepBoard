# 직접 읽을 변경 3곳

1. **`src/RestorationSceneView.tsx` — `inspectGroup`(62), 묶음 제목 렌더(106).** 기본 수정 요구를 제목의 보기 진입으로 옮긴다. 현재 원 ID와 같은 SceneGroupControls/send를 재사용하며 busy/pending/readonly이면 열지 않는다. 확인할 실패: 집중 보기 portal이 기존 정정창을 가리지 않는가. `tests/scene-path-unification.test.ts`가 실제 callback/qualified 명령/원값 보존을 검사한다.
2. **`src/piece-face-values.css` — `.is-compact-face .piece-face-content [data-compact-name]`, 숫자 strong 규칙.** scene과 관측 화면이 같은 두 줄 이름을 사용한다. 긴 한 단어도 줄바꿈하며 숫자의 line-height가 더 넓은 strong 선택자에 덮이지 않게 한다. 전후 실제 Chrome의 값 넘침 10→0이 지원 근거다. 두 줄보다 긴 이름 두 곳은 남는다.
3. **`tools/lightweight-recognition/generate-photo-definitions.mts` — `APPROVED_RUMMIKUB_RULE_REVISION`(42), 입력 SHA 검사(105).** 원 계약 pin을 지우지 않고 정확한 원 SHA→승인 현재 SHA 한 쌍만 허용한다. 생성기가 소비하는 네 색과 전체 정의/index는 동일하고 다른 변조는 계속 거부한다. `tests/photo-definitions.test.ts`의 정확 provenance·변조 회귀를 함께 읽는다.

흐름: 제목 탭 → 기존 정정창 → 원 qualified 회원의 값/명령 → 기존 저장 → 새로고침 후 원 ID로 검증.

핵심 단어: inspect(살펴보기), correction(정정), preserve(보존), regression(회귀), provenance(출처 이력).

짧은 업무 표현: “Open the details.” “Keep the original ID.” “Run the full test suite.”

“The group title opens the details. We keep the same edit and save path. The full test suite checks the change.”

소유권 확인: **표시 버튼을 옮겨도 원 ID를 새로 만들지 않아야 하는 이유를 영어 두 문장으로 설명해 보세요.** 상세 UI는 달라도 저장할 실물의 정체성은 같다는 점을 코드에서 찾으면 됩니다.
