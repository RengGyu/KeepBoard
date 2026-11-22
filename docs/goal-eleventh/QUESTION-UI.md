# 같은 아줄 인쇄판의 네 모서리 조작

독립 사진 1장(3863715)의 기존 최종 high 저장본을 조건마다 다시 열었다. 감독이 Chromium 계열 Chrome과 iPhone 에뮬레이션 WebKit에서 실제 터치 이벤트를 보냈다. 한 질문에서 네 모서리를 확정한 뒤 정상 저장 버튼, 새로고침, 실제 재개 API, 모서리 수정, 삭제와 건너뛰기를 확인했다. 같은 저장소를 다음 조건으로 이어 쓰지 않았다.

| 엔진·화면 | 정상 탭 | 필요한 스크롤 | 사진에 겹친 고정 요소 | 영역 / 연결 / 틀림 | 봉인 좌표를 수치로 직접 넣었을 때보다 보류된 타일 | 캡처 |
|---|---:|---:|---:|---:|---|---|
| chrome 844×390 | 4 | 0 | 0px² | 7 / 27 / 0 | pattern-row-4 item-32 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/chrome-landscape/01-question.jpg) · [저장 그림](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/chrome-landscape/03-registered.jpg) |
| chrome 390×844 | 4 | 0 | 0px² | 7 / 27 / 0 | pattern-row-2 item-27 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/chrome-portrait/01-question.jpg) · [저장 그림](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/chrome-portrait/03-registered.jpg) |
| webkit 844×390 | 4 | 0 | 0px² | 7 / 28 / 0 | 0 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/webkit-landscape/01-question.jpg) · [저장 그림](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/webkit-landscape/03-registered.jpg) |
| webkit 390×844 | 4 | 0 | 0px² | 7 / 28 / 0 | 0 | [질문](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/webkit-portrait/01-question.jpg) · [저장 그림](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/webkit-portrait/03-registered.jpg) |

연결 수는 원래 실물 ID·관측 ref·영역·칸이 서로 이어진 저장 항목으로 셌다. 네 점의 저장과 정상 저장 후 재개, 실제로 다른 좌표로 수정한 뒤에도 원래 관측값과 이전 스냅숏을 유지했다. 임의로 좌표를 바꾼 수정 조작은 기본 네 탭의 성적과 분리했다. 각 저장 단계의 오배치도 원사진으로 확인했다. [브라우저별 원사진 대조](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/director-check.json) · [서버 응답과 캡처 SHA 검증](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/verified.json)

화면에서 기준 그림은 벽의 위쪽과 네 모서리를 보여 준다. 가운데 사진에는 같은 개인판의 준비 줄 일부와 바닥 끝이 잘려 있다. 질문이 사라진 뒤 저장 그림의 일부 긴 영문 색상 설명은 좁은 칸에서 여러 줄로 이어지고, 세로 화면의 하단 저장 버튼이 다음 줄 일부와 겹친다. 질문 중의 사진 가림을 잰 값은 답한 뒤의 그리드 가독성을 나타내지 않는다. 실제 iPhone 시험은 미측정이다.

봉인 소수 좌표를 직접 넣은 결과는 28칸(아줄 1장)이다. 실제 브라우저가 PATCH로 보낸 네 점을 그대로 꺼내 다시 투영하면 위 네 화면의 결과가 각각 정확히 재현된다. Chrome 세로에서 추가로 보류한 1개는 둘째 준비 줄 오른쪽 노랑 타일, 가로의 1개는 넷째 준비 줄 오른쪽 검정 타일이다. WebKit에서는 두 방향 모두 28개를 유지했다. 추가 오배치 0건이다. 첫 모서리를 의도적으로 움직인 수정 시험에서는 Chrome 27→25개, WebKit 28→26개(각 두 방향·같은 1장)였고, 수정 결과는 재개 후에도 유지됐다. [실제 탭 좌표 재생](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/director-four/touch-coordinates-replay.json)

일부 저장 직후 캡처에는 알림과 비활성 저장 버튼이 일시적으로 남았다. 화면 아래의 ‘직접 정합 전 판독’은 원래 모델 판독 건수이고, 영역 그림의 ‘실물 연결’은 네 점을 입력한 뒤 저장한 건수다. 독립 검토에서도 같은 4조건·사진 1장의 원사진과 그림을 대조했다. [캡처·원응답 독립 검토](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/independent-review/REVIEW.ko.md)
