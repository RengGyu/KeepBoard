# 읽을 diff 세 곳

1. [pieceFaceValues.ts:44](../../src/pieceFaceValues.ts#L44) — `compactFaceContent`. **이름과 보조 칩의 역할 분리**가 핵심이다. 이전에는 종류/역할을 제목으로 올리고 같은 값의 분포로 숨겼다. 이제 이름 필드만 제목이며 다른 식별 원문은 칩이다. 뒷면은 계속 우선한다. `tests/compact-identity.test.ts`가 같은 값의 여러 회원·원문·종류 동등·뒷면을 확인한다.
2. [compact-name-fit.ts:10](../../src/compact-name-fit.ts#L10) — `fitCompactName`. **폭과 글자 크기의 단위**를 읽는다. 실제 단어의 local `scrollWidth`로 줄이고 최소 10px 뒤에는 말줄임한다. 각 단어는 nowrap, 부모만 단어 사이에서 두 줄을 쓴다. 확대/회전된 카드에서 viewport Range 폭을 fitting에 혼합하면 크기가 잘못된다. `tests/compact-name.test.ts`와 실제 Chrome 12개 fixture가 이를 확인한다. Range는 별도 측정에서 끊김을 센다.
3. [generate-photo-definitions.mts:43](../../tools/lightweight-recognition/generate-photo-definitions.mts#L43) — `rummikubColorInput`. **소비하는 값만 pin**한다. 이전 전체 파일 SHA 예외를 삭제하고 AST에서 실제 export의 문자열 배열과 import 값을 비교한다. `tests/photo-definitions.test.ts`는 무관한 native 변경 허용·색 변경/순서 변경/비 literal 거절·120정의/index 동일을 확인한다.

흐름: 원 실물/선언 속성 → 기존 effective 값 → 이름·숫자·원문 칩 → 공용 CompactName → 실제 Range 전후 측정. 화면 선택은 기존 qualified ID → 기존 editor → 단일 저장 → 새로고침 경로다. 판정·저장 schema는 변경하지 않았다.

기본 더미 경로는 [GameEssentials.tsx:53](../../src/GameEssentials.tsx#L53)의 `pileOnlyTemplates` 조건과 기존 `TemplatePileChip`을 재사용한다. 이것은 명시된 더미의 표시 축약이며 더미 회원을 추론하지 않는다. 실제 22조건 결과와 한계는 [RESULTS](RESULTS.md), 원시 근거는 [EVIDENCE](EVIDENCE.md)에서 확인한다.

개발 영어: **title** 제목, **chip** 보조 칩, **word boundary** 단어 경계, **pin** 고정 값, **regression** 회귀.

- “Keep the raw value.” 원값을 유지하세요.
- “The word stays on one line.” 단어는 한 줄에 있습니다.
- “Run the full test suite.” 전체 테스트를 실행하세요.

설명 예: “We use only name fields for the title. Other text is a small chip. The tests check saved IDs and values.”

소유권 질문: 이 변경에서 왜 종류값을 제목 대신 칩으로 표시하는지 영어 두세 문장으로 설명해 보세요.
