# 읽을 diff 세 곳

VERIFIED: 사진 판독을 다시 수행한 변경이 아니라, 같은 저장 결과에 대한 표시·질문 정책 변경이다. 전체 기술 설명을 읽지 않아도 다음 세 곳으로 경계를 확인할 수 있다.

| 파일·위치 | 전 → 후 | 실패를 막는 경계 |
|---|---|---|
| `shared/readingInteraction.ts:17` / `classifyReadingInteractions` | 각 issue를 확인 요구로 노출 → 세 조건과 실제 한 탭 답변 대상을 확인한 userQuestions만 노출 | 일반 편집창 열기·미독·확정된 축은 답변 요구가 아님. 다른 owner/source의 원인을 합치지 않음 |
| `src/pieceFaceValues.ts:31` / `compactFaceContent` | 종류·중복 숫자가 제목/주값처럼 보임 → printedName 제목·주 numeric 하나·별도 보조 값 | 이름을 지어내지 않음. 주값과 같은 숫자인 벌점 1도 다른 속성이면 유지 |
| `src/stateTemplateView.ts:76` / `confirmedObservedLine` | 세로 물리 축을 그대로 긴 작업면으로 표시 → 확정 순서를 가로 UI에 배치 | UI에서 값/회원 재정렬 없음. 미확정 축은 그대로 유보. public은 사진 범위가 아니라 declaredPartition만 사용 |

흐름: 저장 receipt → 공유 projection·세 조건 분류 → 표시 순서/미확인/접힌 진단 → 사용자가 원할 때 원 ID 정정 → 기존 기록·저장.

검증 연결: `tests/minimal-interaction-policy.test.ts`, `tests/minimal-interaction-ui.test.ts`, `tests/quick-correction.test.ts`와 실제 Chrome 6정정 흐름. 합성 테스트는 새 사진 정확도를 증명하지 않는다.

개발 영어: **receipt**(원 응답 기록), **evidence**(근거), **diagnostic**(진단), **optional**(선택 사항), **preserve**(보존).

- “Show unknown values quietly.” 미확인 값은 조용히 표시한다.
- “Keep the original receipt.” 원 receipt를 보존한다.
- “The user can edit one item.” 사용자가 실물 하나를 정정할 수 있다.

The screen uses the same saved data. It asks only useful questions. The original receipt stays the same.

사용자 지시대로 이번 마감에서 추가 확인 질문이나 과제는 요구하지 않는다.
