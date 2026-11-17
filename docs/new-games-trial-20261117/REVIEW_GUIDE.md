# 호출 전 변경 검토

Must-read diff는 세 곳이다.

- `src/GenericPieceArt.tsx:32`: 보존된 secondary printedName의 원문은 그대로 표시하고 잘리는 작은 라벨만 생략한다. 다른 숫자/속성 라벨과 제목 선택은 같다. `tests/compact-identity.test.ts`가 원문 보존과 small 태그 부재를 확인한다.
- `tools/readouts/component-presentation.source.json`: 공식 근거12행 → 기존 생성기 → exact-pin 표시 선언. identity는 우선순위 목록이며 복합 도시쌍 formatter가 아니다. 이유 있는 빈 배열은 기존 fallback을 유지한다. 데이터와 판독 계약/판정은 분리된다.
- `tests/undeclared-identity-regression.test.ts:9`: 새 identity3종을 뺀401종류×5개가 동결 bc68514 oracle과 같아야 한다. 분모 변경만 반영하며 oracle/보존 단언은 줄이지 않는다.

흐름: 공식 계약·구성물 근거 → 표시 선언 → 같은 입력 비교 감사 → 봉인/소스 커밋 → 실제 사진당1회 → 원본 결과 보존·정정 저장·재개 → 측정 보고. 합성 감사는 새 사진 인식 정확도를 증명하지 않는다.

영어: seal(봉인), sample(표본), retry(재시도), regression(회귀).

“Keep the sealed sample.” / “Do not retry the read.”

“The old fallback is still here.” / “We hide the small label, but keep the value.”

소유권 확인: 미선언 종류에서 왜 category만으로 새 제목 규칙을 켜면 안 되는지, 영어 두 문장으로 설명해 보세요.
