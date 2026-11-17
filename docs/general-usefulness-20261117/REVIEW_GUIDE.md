# 읽을 diff 세 곳

1. [componentPresentation.ts](/Users/jeonggyuju/Project_folder/KeepBoard/shared/readouts/componentPresentation.ts:12) — `presentationIdentityState`
   - 이전: 생성 결과의 빈 배열이 미선언 fallback과 섞였다.
   - 이후: 속성 생략은 `undeclared`, `[]`는 `none`, ID 목록은 `declared`다. 정확한 팩 일치 선언만 소비한다.
   - 실패 경계: 기존에 자동 생성된 빈 배열392개를 그대로 `none`으로 바꾸면 이름 정책을 잃는다. 생성기와 미선언 회귀가 이 구분을 지킨다.

2. [pieceFaceValues.ts](/Users/jeonggyuju/Project_folder/KeepBoard/src/pieceFaceValues.ts:49) — `compactFaceContent` / `compactFaceForPiece`
   - 흐름: 원 실물의 effective 값 → exact 선언·표시 비해당 mask → 이름/분류/부분 선택 → 같은 원 실물 면.
   - 부분은 기존 property ID를 묶을 뿐 새 값·회원·격자·판정을 만들지 않는다. 0은 값이고 수동 null은 미상이며 명시 뒷면이 우선한다.
   - 렌더는 [CompactFaceParts.tsx](/Users/jeonggyuju/Project_folder/KeepBoard/src/CompactFaceParts.tsx:5). 한 부분의 분류와 숫자를 함께 보여 주고 새 선택 ID를 만들지 않는다.

3. [compact-ui-metrics.mjs](/Users/jeonggyuju/Project_folder/KeepBoard/tools/compact-ui-metrics.mjs:398) — 노출률과 실물 세로 구간 합집합
   - 이전: 속성이 저장되거나 넓은 영역 상자가 있어도 실제 첫 화면의 유용성을 알 수 없었다.
   - 이후: 고정된 정답 사실의 qualified 필드가 실제로 보이는지와 실물 표현의 높이를 분리해 측정한다.
   - 한계: DOM/Range 가시 후보이며 실제 픽셀 가림이나 인식 정확도 검증은 아니다. 같은 숫자가 다른 속성에 보인다고 정답 노출로 세지 않는다.

직접 검사: `tests/compact-parts.test.ts`, `tests/undeclared-identity-regression.test.ts`, `tests/component-presentation.test.ts`, `tests/restoration-scene-ui.test.ts`, `tests/compact-ui-metrics.test.ts`. 관련 검사와 전체 npm test 결과를 구분해 [EVIDENCE.md](EVIDENCE.md)에 적었다.

개발 영어: `declaration` 선언, `fallback` 기본 대체 동작, `part` 부분, `exposure` 노출, `preserve` 보존.

- “Keep the original value.”
- “This part has no name.”
- “The test checks visible values.”

쉬운 설명: “An empty list means no identity. A missing list keeps the old rule. Each part shows its own values.”

이해 확인: `[]`와 속성 생략을 같은 상태로 처리하면 어떤 문제가 생기는지 위 세 문장을 바탕으로 설명해 보세요.
