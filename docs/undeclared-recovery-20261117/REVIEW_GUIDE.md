# 미선언 복구 검토 가이드

VERIFIED 범위와 전체 검증 결과는 [RESULTS](RESULTS.md)·[EVIDENCE](EVIDENCE.md)를 따른다.

## Must-read Diff 1

- File: `src/pieceFaceValues.ts:44`, `compactFaceContent` / `compactFaceForPiece:71`.
- Importance: 제목과 알려진 값 보존을 분리하는 제품 정책.
- Before: 빈 identity 목록에도 새 category 정책이 적용되어 기존 일반 칩이 사라졌다.
- After: nonempty identity 목록만 새 정책을 활성화한다. 미선언은 bc68514 제목/칩/숫자 선택이다. 알려진 값이 하나도 선택되지 않을 때 원문 하나만 보조값으로 보존한다. 선언 identity 미상+printedName known도 보조값으로 보존한다.
- Failure case: category만 존재한다고 새 정책을 적용하면 손실이 재발한다. known color/number가 있다는 사실과 실제 표시할 원문을 구분한다.

## Must-read Diff 2

- File: `tests/undeclared-identity-regression.test.ts:9` 및 `tests/fixtures/compact-face-bc68514.ts`.
- Importance: 동결한 이전 동작과 실제 404종류×5입력을 직접 대조한다.
- Key point: 제목·칩·숫자·뒷면·미확인 선택은 동일해야 한다. 보조값은 기존 선택이 전부 비었을 때만 허용하며 알려진 원문이어야 한다. 원값 변조와 신규 category/N/A 활성화도 금지한다.
- Limit: 합성 selector 회귀이며 실제 사진 정확도를 증명하지 않는다.

## Must-read Diff 3

- File: `tools/compact-face-audit.ts:92`, `compareAuditResults`; 직접 회귀는 `tests/compact-face-audit.test.ts`의 paired comparisons.
- Importance: 순감소가 악화를 숨기지 못하게 한다.
- Before: 총수 감소만 보면 반대 방향 손실을 놓친다.
- After: case ID/inputSHA 일치 확인 → 각 지표의 양방향 사례 목록 → 각 방향 고유 게임 수 → 표.
- Failure case: 사례 교체·중복·입력 SHA 불일치는 비교를 거부한다.

흐름: 원 계약/현재 effective 값 → exact-pin 선언 조회 → identity 선언 여부로 selector 분기 → 제목/칩/보조값 → 원값은 그대로 저장.

영어 단어: fallback(기존 경로), literal(원문), regression(회귀), preserve(보존).

- “Keep the old fallback.” / “Show the known value.” / “The audit has no regressions.”
- “The title uses the declared identity.”
- “A known name can stay as a small extra value.”

소유권 확인: category만 선언된 종류에서 왜 새 분류 규칙을 활성화하면 안 되는지 설명해 보세요. 이 변경을 영어 2문장으로 설명할 때는 위 문장을 활용할 수 있습니다.
