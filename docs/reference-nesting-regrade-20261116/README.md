# 참조·중첩·무료 재채점

사용자 승인 2026-11-16. 이전 라운드 미커밋 47파일을 `4c57519`에 먼저 커밋했다. 기존 구현솔·구현솔2 actual/effective/runtime `gpt-6.1-sol/high`, Normal 설정을 확인하고 [UI 카드](sol1-task.md)와 [공유 계약 카드](sol2-task.md)로 분담했다.

사진·봉인 메모·채점표는 작업자에게 전달하지 않았다. 실제 저장 응답의 텍스트 메시지와 request/definition/transforms만 형식 회귀 입력으로 쓴다. 원본 7세션/응답과 이전 봉인 자료는 SHA로 고정했고 결과는 Git 밖 별도 재생 복사본에 쓴다. 유료 호출·키 접근·새 프로필 작성은 범위에 없다.

## 판정 보정

젝스님트의 기존 ‘5가로줄’ 판정은 평가 오류다. 기존 메모와 결과 파일을 수정하지 않고, 사용자가 제공한 순서 규칙 근거를 [별도 재판정](supervisor/six-nimmt-adjudication.json)에 남겼다. 네 세로줄은 각각 역방향에서 오름차순을 만족하고 다섯 가로줄은 양방향 모두 위반한다. `0/5 → 4/4`는 평가 단위 보정이며 새 인식 성능 향상으로 세지 않는다.

## 재현

무료 재생: `node --import tsx docs/reference-nesting-regrade-20261116/supervisor/replay-seven.mts before|after`.

기존 성공 회귀: `node --import tsx docs/reference-nesting-regrade-20261116/supervisor/replay-fixed.mts before|after`.

원본 세션은 쓰지 않는다. 재생 복사본은 원 piece ID/값을 보존하고 새 디코더가 만든 구조 결과만 교체한다. 원 hostedWire와 별도 원 receipt 파일은 그대로 보존한다. 제품에서의 저장본 재해석과 화면은 담당자의 실제 계약 도착 뒤 감독이 통합 확인한다.
