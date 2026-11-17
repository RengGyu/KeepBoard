# 지속 화면 측정 계약

같은 11저장본 × portrait390×844 / landscape844×390, Chrome DSF2에서 전후를 비교한다. 저장본은 현재 표시값 검증에만 쓰며 선언 생성 근거가 아니다.

`tools/compact-ui-metrics.mjs` v1.4를 재사용한다. 기존 단어 중간 끊김(`Range.getClientRects`의 기하학적 줄 묶음), 종류값과 같은 카드 제목, 확인 필요·미확정·근거 문구 집계를 유지한다.

- `chipRepetitions`: 표시된 비어 있지 않은 칩에서 구성물 종류 ID·속성 ID·공백 정리한 원문이 같은 두 번째 이후 항목 수. 제목은 제외하고 스크롤 밖 표시 DOM은 포함한다. 이 집계는 표시 억제에 쓰지 않는다.
- `nonApplicableUnknown`: exact-pin 표시 선언을 현재 effective 값에 적용한 비해당 ID와 실제 표시 미확인 배지 ID의 교집합. 새 UI의 `data-compact-unknown-properties`는 실제 표시 ID만 포함한다. 이전 UI는 ID 메타데이터가 없으므로 변경 전 selector가 산출한 qualified 원 실물별 배지 ID를 별도로 동결하여 사용한다. 텍스트로 속성을 추측하지 않는다.
- 원시 칩 경계는 부모 content box의 padding 침범도 별도 기록한다. 이 수치는 래스터 글리프·가림·모든 변환을 증명하지 않는다. 최종 padding 수정은 실제 카드 경계 검사와 캡처로도 확인한다.

새 선언 감사는 기존 네 합성 시나리오를 유지하고 선언 identity 전부 미상 시나리오 및 정확한 subtype literal별 비해당 미상 사례를 추가한다. 합성은 표시 selector/SSR 검사이며 새 사진 인식 정확도나 실물 배치 정답 인증이 아니다.

원시 JSON·캡처·원본 SHA·실행 로그는 `/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117`에 보존한다. 이후 UI 라운드도 위 다섯 항목의 전후 수치를 보고한다. 사진 단위 재촬영 안내는 행동 요구에서 예외로 구분한다.
