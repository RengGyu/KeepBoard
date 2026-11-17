> 현재 UI 정책은 [미선언 복구 검토 가이드](../undeclared-recovery-20261117/REVIEW_GUIDE.md)를 우선한다. 이 문서는 앞선 선언 구현의 검토 근거다.

# 필독 diff 세 곳

1. [생성 규칙](../../tools/readouts/component_presentation.py)의 `generate_presentation` — 계약의 string이라는 타입만으로 정체성을 추정하지 않는다. 작성 profile의 명시 식별 필드와 별도 authoring 규칙을 근거로 초안을 만들며, generic base printedName만 있으면 미선언이다. 실패 조건은 없는 속성 ID·잘못된 discriminator 타입·source pin 불일치이며 생성 단계에서 거절한다.
2. [공통 표시](../../src/pieceFaceValues.ts)의 `compactFaceContent` / `compactFaceForPiece` — 이전 임의 텍스트 칩에서 선언 identity 우선 제목과 category-only 미상 칩으로 바뀌었다. 현재 effective 값 → exact-pin 표시 선언 → 제목/비해당 unknown mask → 일반 면·더미 순서이며, 원 readout을 쓰지 않는다. `declared identity outranks generic printedName...` 검사와2107 감사가 이를 확인한다.
3. [선택 게임 연결](../../tools/readouts/client-assets.ts)의 `gameDataAssets`와 [브라우저 cache](../../src/gameData.ts) — 모든421 선언을 초기 번들에 넣지 않고 선택 게임 payload에 연결한다. pin이 다른 표시 계약만 버리고 원래 유효한 구형 readout은 계속 연다. `actual Vite browser alias exposes sparse shared API...` 검사가 단일 fetch와 sparse alias를 확인한다.

판독 요청용 propertyApplicability는 그대로이며, 새 subtype 조건은 표시에만 적용한다. 이 분리로 기존 판정·미확인 질문·저장값을 유지한다. 공식 근거가 없는 종류까지 자동 확정한 것은 아니다. [404 미선언 전체 목록](UNDECLARED.md)을 함께 읽는다.

Development English: identity(정체성), category(분류), declaration(선언), applicable(해당하는), fallback(대체 표시).

- “The value is known.”
- “This field does not apply.”
- “The old data stays valid.”

“We use the declared identity as the title. We hide the category when the identity is known. We do not change the saved value.”

소유권 확인: 표시용 비해당 규칙이 판독 요청의 적용성까지 바꾸면 어떤 결과가 달라질까요? 위 변경을 영어 두세 문장으로 설명해 보세요.
