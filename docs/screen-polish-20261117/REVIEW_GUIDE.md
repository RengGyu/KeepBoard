# 읽을 diff 세 곳

1. [component_presentation.py:26](/Users/jeonggyuju/Project_folder/KeepBoard/tools/readouts/component_presentation.py:26) `validate_category_colors` → `src/pieceFaceValues.ts::categoryRow`
   - 선언된 visible 분류 속성의 정확한 원문만 색·짧은 한글 이름과 연결한다. 미상·수동 null·다른 대소문자/공백·미선언은 기존 표시다.
   - 색 선언 → exact 속성/literal 조회 → `categoryPresentation` → 같은 원 실물 면이라는 흐름이다. 원값은 번역하지 않는다. 고정 회귀는 `tests/category-face-color.test.ts`다.

2. [CompactFaceParts.tsx:5](/Users/jeonggyuju/Project_folder/KeepBoard/src/CompactFaceParts.tsx:5) `categoryFaceAttributes`와 `src/piece-face-values.css`
   - 색과 라벨은 같은 속성·원문 marker를 유지한다. 색 면과 텍스트가 같은 속성을 가리켜도 텍스트는 한 번만 그린다.
   - 기존 고정 높이 대신 실제 내용 높이와 최소44px를 쓴다. 긴 값과 배지를 숨겨 넘침을 없애지 않고 공간을 허용한다. 원래 등록된 칸/배열 좌표·원 선택 ID는 유지한다.
   - 색이 너무 밝으면 어두운 잉크, 어두우면 흰 잉크의 실제 대비를 비교해 선택한다.

3. [compact-ui-metrics.mjs:641](/Users/jeonggyuju/Project_folder/KeepBoard/tools/compact-ui-metrics.mjs:641) `generalTextOverflow` / `physicalFaceBlankArea`
   - 전에는 이름/값만 검사했다. 이제 직접 텍스트를 가진 요소와 native form 값을 검사하고, 자체 scroll 초과와 조상의 고정 Range 잘림을 기록한다.
   - 의도한 말줄임·접근 가능한 스크롤·일반 잘림을 구분한다. 빈 면적은 실제 정보 영역의 합집합으로 계산한다. DOM 기하와 실제 픽셀 판정의 차이는 [METRIC_DEFINITION.md](METRIC_DEFINITION.md)를 읽는다.
   - 실제 DOM fixture76개와 같은35조건 전후를 비교하며, Node browser skip을 브라우저 통과로 대신하지 않는다.

검사 중 발견한 두 테스트 보수: `tests/compact-parts.test.ts`는 색 칸과 문자에 같은 출처 marker가 있다는 이유로 실제 문자가 두 번 렌더됐다고 판단하지 않는다. `tests/fastest-http.test.ts`는 짧은 반복 횟수 대신 여섯 reader의 진입 신호와 마지막 job 진행문서의 영속화를 기다린다. 판독기·저장 제품 로직은 변경하지 않았다.

개발 영어: `literal` 원문값, `palette` 색 목록, `overflow` 넘침, `density` 밀도, `preserve` 보존.

- “Keep the original value.”
- “Count clipped text.”
- “The cell uses a declared color.”

쉬운 설명: “The label is short. The stored value stays the same. The card fits its content.”

이해 확인: 짧은 라벨을 그릴 때도 원래 property ID와 literal을 함께 남겨야 하는 이유를 위 세 문장을 바탕으로 설명해 보세요.
