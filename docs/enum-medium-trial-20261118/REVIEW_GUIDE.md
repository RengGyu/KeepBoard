# 읽을 diff 3곳

1. `shared/lightweightRecognition.ts::compileObservationTask / observationPropertyValueEnum`: 현재 팩의 정규값을 새 요청에만 복사한다. 저장 요청은 현재 선언으로 다시 해석하지 않는다. 입력 선언 → 요청에 고정한 목록 → provider schema/decoder 순서다.
2. `server/ai/terraValueEnums.ts::constrainTerraValueEnums / normalizeTerraValueEnumItems`: 종류별·속성별 nested anyOf로 exact JSON 문자열 또는 null+이유를 허용한다. 목록 밖 값은 해당 claim만 format-invalid이며 원응답은 보존한다. 목록 없는 요청은 기존 path 그대로다.
3. `shared/readouts/componentPresentation.ts::resolveCategoryColor`와 `tests/category-face-color.test.ts`: 정규 key와 exact 구형 표시별칭을 분리한다. 색 찾기는 표시만 바꾸며 raw 저장값을 교정하지 않는다.

실제 API 수락·medium 품질은 로컬 테스트 통과만으로 알 수 없다. 같은 사진/봉인 메모의 유료 최대6회 결과와 이 코드 검증을 구분한다. 기본 effort는 바꾸지 않는다.

영어: enum=허용값 목록, alias=표시 별칭, pinned=고정된, unchanged=그대로인. “The list is fixed.” “Old values stay unchanged.” “This request uses medium.” 데이터 흐름을 설명할 때 “We copy the list into the request. Unknown values use null.”이라고 말할 수 있다.
