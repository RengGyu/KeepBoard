# 질문 화면과 네 점 입력

보존된 타이니 타운 사진 한 장을 두 엔진에서 세로와 가로로 열었다. 8회차와 원사진·관측값·리시트·기기 화면 크기·측정 함수 1.13의 SHA를 맞췄다. 감독이 직접 실제 터치, 되돌리기, 저장, 새로고침, 재개 API, 수정, 삭제 및 건너뛰기를 재실행했다. 관련 후보 커밋은 84b39d3이다.

| 엔진·방향 | 정상 탭 | 정상 입력 스크롤 전→후 | 사진 밖 / 가림 면적 | 저장한 정답 칸 전→후 | 원본 캡처 |
|---|---:|---:|---:|---:|---|
| chrome-portrait | 4 | 1→0 | 0 / 0px² | 1→1 | [화면](/Users/jeonggyuju/KeepBoard-private/goal-ninth/question-ui/supervisor-four/chrome-portrait/01-question.jpg) |
| chrome-landscape | 4 | 2→0 | 0 / 0px² | 2→1 | [화면](/Users/jeonggyuju/KeepBoard-private/goal-ninth/question-ui/supervisor-four/chrome-landscape/01-question.jpg) |
| webkit-portrait | 4 | 1→0 | 0 / 0px² | 2→2 | [화면](/Users/jeonggyuju/KeepBoard-private/goal-ninth/question-ui/supervisor-four/webkit-portrait/01-question.jpg) |
| webkit-landscape | 4 | 2→0 | 0 / 0px² | 2→2 | [화면](/Users/jeonggyuju/KeepBoard-private/goal-ninth/question-ui/supervisor-four/webkit-landscape/01-question.jpg) |

사진 경계와 내부에서 단계별 121곳을 눌러볼 수 있는지 확인했다. 각 조건 29회 모두 사진이 보였고 고정 버튼이 덮은 면적은 0이었다. 기준 그림에서 가장 작은 글자는 10.4px였다. 캡처를 직접 보면 가로에서는 왼쪽 안내와 오른쪽 사진을 동시에 볼 수 있다. 세로에서는 가로로 긴 원사진이 338×181px로 줄고 위아래 여백이 크다. 사진 전체가 보이는 것과 작은 칸을 정확히 누르기 쉬운지는 별개다.

Chrome 가로에서 종전의 두 정답 칸 중 r3c3 한 칸이 보류됐다(1조건·1게임·1장). 실제 전송 좌표와 화면 크기를 기록했다. 화면이 바뀌면 같은 봉인점의 CSS 픽셀 반올림도 달라진다. r3c4는 유지됐다. ±3% 오차 시험의 동일 실수 좌표와 실제 손가락 입력의 결과를 별도로 보고한다. 에뮬레이션이며 실제 iPhone은 미측정이다.

| 질문 화면 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 가능 조건 |
|---|---:|---:|---:|
| wordSplit | 0/0 | 0/0 | 4 |
| clippedWords | 0/0 | 0/0 | 4 |
| kindAsCardTitle | 0/0 | 0/0 | 4 |
| questionLikeStatuses | 0/0 | 0/0 | 4 |
| chipRepetitions | 0/0 | 0/0 | 4 |
| nonApplicableUnknown | 0/0 | 0/0 | 4 |
| generalTextOverflow | 0/0 | 0/0 | 4 |
| intentionalEllipsis | 0/0 | 0/0 | 4 |
| firstScreenContentRatio | 0/0 | 0/0 | 4 |
| physicalFaceBlankAreaRatio | 0/0 | 0/0 | 4 |
| 핵심 노출률(분자/분모) | — | — | 0 · 네 조건 모두 0/0 |
| 봉인 분모값 | 0/0 | 0/0 | 4 · 분모 0 유지 |

원자료는 private `goal-ninth/question-ui/supervisor-four`의 proof.json, 터치 이벤트, 저장본과 캡처, `supervisor-comparison`의 사례별 전후 수치·경로·SHA에 있다. 페이지 전체 측정에는 배경 문구도 포함된다. 기존 잘린 단어 감지 16개와 반복 칩 23개는 네 조건 모두 그대로였다. 핵심값 분모가 0인 질문 화면에서 복원 값의 가독성 효과를 판단할 수 없다.
