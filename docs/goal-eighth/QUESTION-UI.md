# 질문 화면과 실제 조작

감독이 Chrome과 WebKit에서 같은 저장 원사진 1장을 열었다. 원사진에 모서리 네 곳을 누른 뒤 저장·새로고침·수정·삭제·건너뛰기를 화면에서 조작하고, 정상 재개 API로 보드를 다시 열었다.

| 환경 | 원사진 탭 수 | 탭을 위한 추가 스크롤 | 저장 격자에 남은 칸 | 미확인 실물 | 원본 캡처 |
|---|---:|---:|---|---:|---|
| Chrome 390×844 | 4 | 1 | r3c4 | 30 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-portrait/01-question.jpg) · [정합](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-portrait/03-registered.jpg) · [재개](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-portrait/05-reopened.jpg) |
| Chrome 844×390 | 4 | 2 | r3c3, r3c4 | 29 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-landscape/01-question.jpg) · [정합](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-landscape/03-registered.jpg) · [재개](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/chrome-landscape/05-reopened.jpg) |
| WebKit 390×844 | 4 | 1 | r3c3, r3c4 | 29 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-portrait/01-question.jpg) · [정합](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-portrait/03-registered.jpg) · [재개](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-portrait/05-reopened.jpg) |
| WebKit 844×390 | 4 | 2 | r3c3, r3c4 | 29 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-landscape/01-question.jpg) · [정합](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-landscape/03-registered.jpg) · [재개](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/webkit-landscape/05-reopened.jpg) |

네 번째 탭이 등록 요청 한 건을 보낸다. 별도 확정 버튼은 없다. 건너뛰기는 한 번, 수정은 수정 열기 한 번과 네 번의 탭이다. 잘못된 모서리 순서는 전송 전에 막혔다. 저장된 원응답과 원값, 이전 스냅샷의 SHA는 동일했다. 네 조건에서 모델 요청 0, 페이지 오류 0이다.

원사진상 같은 지점을 목표로 해도 실제 탭은 기기의 픽셀 좌표로 반올림된다. Chrome 세로에서는 3행 3열 실물이 보류되고 나머지 세 조건에서는 연결됐다. 네 조건 모두 3행 4열은 유지됐다. 가로에서는 상단 메뉴와 고정 저장 버튼 사이에 원사진 일부만 보인다. 재개 직후의 임시 알림이 원사진 한쪽을 덮기도 한다. 실제 iPhone Safari는 미측정이다.

모서리 순서 안내와 되돌리기·건너뛰기는 질문에 답하기 위한 행동 요청이다. 원시 지표 1.13과 HTTP 원본 해시는 각 환경의 proof.json 및 상태별 metrics.json에 있다.

최종 후보 46c609d에서 4조건을 감독이 다시 조작했다. 질문을 열면 다음 모서리를 짚으라는 행동 요청이 조건당 1개다(사진 1장, 화면 4개). 1.13의 질문형 상태 문구는 정합 전·후·재개·건너뛴 화면에서 각각 1개였다. 모두 모델 판독 자체의 기존 ‘칸 위치 미확정’ 요약이다. 사용자 정합 뒤에는 적용 시점을 ‘직접 정합 전 판독’이라고 표시했다. 원자료는 private `goal-eighth/question-ui/checked-four/status-audit.json`이다. [질문 캡처 4종 모음](/Users/jeonggyuju/KeepBoard-private/goal-eighth/question-ui/checked-four/question-four.jpg)
