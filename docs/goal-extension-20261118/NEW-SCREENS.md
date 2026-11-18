# 새 저장 그림의 전후 실측

동일한 최초 저장본을 양 제품 버전에서 재생해 Chrome 390×844와 WebKit iPhone 390×844의 첫 화면·다음 화면·전체 페이지를 캡처했다. 사진 A/B 채점과 화면 노출을 별도로 측정했다. 전체 판이 보이는 조건은 가로·세로 양쪽 경계와 모든 overflow 조상까지 검사한다. 사진 기반 일반 배치의 임의 스크롤 영역은 등록 판의 자동 맞춤 대상 밖이다.

| 같은 입력 전→후 | 저장본/게임 | 엔진 조건 | 핵심 노출 | 원 ID 확대→정정→재열기 |
|---|---:|---:|---:|---:|
| 격자·연결 지시 | 8/4 | 16 | 14/74→18/74 | 10 성공 · 6 대상 밖 |
| 트랙·도시·노선 형식 | 6/3 | 12 | 7/58→11/58 | 8 성공 · 4 대상 밖 |
| 기존 기본 3종 | 6/3 | 12 | 30/52→30/52 | 4 성공 · 8 대상 밖 |
| 서식지판 잘림 보수 | 6/3 | 12 | 30/52→30/52 | 6 성공 · 6 대상 밖 |
| 새 3게임 식별 선언 | 6/3 | 12 | 24/46→24/46 | 12 성공 · 0 대상 밖 |
| 색·재질 보존을 포함한 새 3게임 최종 | 6/3 | 12 | 24/46→24/46 | 12 성공 · 0 대상 밖 |

서로 다른 단계의 측정이다. 첫 묶음은 화면 맞춤 전후, 두 번째 묶음은 트랙·도시 표시 추가 전후, 세 번째 묶음은 새로 읽은 실제 저장본을 격자 기본 적용 시점과 게임별 기본 설정 직후에 각각 열어 비교했다. 네 번째 묶음은 같은 저장본 6개에서 서식지판 잘림을 수정한 직접 전후다. 다섯 번째와 여섯 번째 묶음은 동일 P5 원본 6개를 선언 적용 전과 두 적용 버전에서 각각 열어 비교했다. 각 사진의 원래 저장 데이터를 동일하게 고정했다. 결과를 읽은 뒤 점수나 분모를 바꾸지 않았다.

눈으로 확인한 팬데믹 등록 화면에는 도시 목록의 Montréal·Washington·Atlanta와 여러 실제 실물이 함께 보였다. 세븐 원더스는 숫자 1·2·3을 붙인 빈 판과 끼워 둔 카드의 단순한 모양으로 나타났다. 티켓은 확대 전에는 어떤 열차가 어느 도시를 잇는지 지도만으로 알아보기 어려웠다. [이전 8개 저장본의 시각 검토](BOARD-FIT.md)

감독이 새 3게임의 원본 6개를 두 구현에서 각각 독립적으로 다시 열었다. 양 엔진 전후 24화면의 원사진·원응답 SHA와 핵심 노출 분자·분모가 모두 일치했고 별도 정정·재열기 12건이 통과했다. 현재 판정은 [식별값과 색 원문 표시](P5-IDENTITIES.md)에 있다.

## 격자·연결 지시

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 10/4 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 0/0 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 2/1 | 0/0 | 0 |
| reachableTextClipping | 2/1 | 0/0 | 0 |
| firstScreenContent | 2/1 | 8/3 | 0 |
| blankFaceRatio | 2/1 | 4/2 | 0 |
| coreExposed | 2/1 | 0/0 | 0 |
| horizontalHiddenWidth | 10/4 | 0/0 | 0 |
| clippedBoards | 10/4 | 0/0 | 0 |
| clippedBoardTexts | 2/1 | 0/0 | 0 |
| clippedBoardControls | 10/4 | 0/0 | 0 |
| smallestRenderedBoardFont | 0/0 | 2/1 | 8 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-assets-ready-eight/`에 있다. 원장 SHA256 `0e4d158717d76720ec72a6bc38c3262f7cabc53b83a2c64543efaec256756ed3`.

## 트랙·도시·노선 형식

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 4/2 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 0/0 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 0/0 | 0/0 | 0 |
| reachableTextClipping | 4/2 | 0/0 | 0 |
| firstScreenContent | 2/1 | 2/1 | 0 |
| blankFaceRatio | 0/0 | 2/1 | 0 |
| coreExposed | 2/1 | 0/0 | 0 |
| horizontalHiddenWidth | 4/2 | 0/0 | 0 |
| clippedBoards | 4/2 | 0/0 | 0 |
| clippedBoardTexts | 4/2 | 0/0 | 0 |
| clippedBoardControls | 4/2 | 0/0 | 0 |
| smallestRenderedBoardFont | 0/0 | 4/2 | 4 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-new-six/`에 있다. 원장 SHA256 `b7d265d28613484f76eecca5b56794bac4a48e102b406c3dcf0be19c62adaea5`.

## 기존 기본 3종

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 0/0 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 0/0 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 0/0 | 0/0 | 0 |
| reachableTextClipping | 0/0 | 0/0 | 0 |
| firstScreenContent | 0/0 | 0/0 | 0 |
| blankFaceRatio | 0/0 | 0/0 | 0 |
| coreExposed | 0/0 | 0/0 | 0 |
| horizontalHiddenWidth | 0/0 | 0/0 | 0 |
| clippedBoards | 0/0 | 0/0 | 0 |
| clippedBoardTexts | 0/0 | 0/0 | 0 |
| clippedBoardControls | 0/0 | 0/0 | 0 |
| smallestRenderedBoardFont | 0/0 | 0/0 | 2 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-existing-six/`에 있다. 원장 SHA256 `c2322b86aaea4cbbab0722640d010c6da90d69c690c622e6f821e9fc5e1d35cd`.

## 서식지판 잘림 보수

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 2/1 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 0/0 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 0/0 | 0/0 | 0 |
| reachableTextClipping | 0/0 | 0/0 | 0 |
| firstScreenContent | 2/1 | 0/0 | 0 |
| blankFaceRatio | 0/0 | 2/1 | 0 |
| coreExposed | 0/0 | 0/0 | 0 |
| horizontalHiddenWidth | 2/1 | 0/0 | 0 |
| clippedBoards | 2/1 | 0/0 | 0 |
| clippedBoardTexts | 0/0 | 0/0 | 0 |
| clippedBoardControls | 1/1 | 0/0 | 0 |
| smallestRenderedBoardFont | 0/0 | 2/1 | 2 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-habitat-six/`에 있다. 원장 SHA256 `704ce3a6f02b90e2f2bc03fe4d3da32237d44c5022deffa0b4b1c53e1279de09`.

## 새 3게임 식별 선언

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 0/0 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 4/1 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 0/0 | 0/0 | 0 |
| reachableTextClipping | 0/0 | 8/2 | 0 |
| firstScreenContent | 6/2 | 2/1 | 0 |
| blankFaceRatio | 4/1 | 4/1 | 0 |
| coreExposed | 0/0 | 0/0 | 0 |
| horizontalHiddenWidth | 0/0 | 4/1 | 0 |
| clippedBoards | 0/0 | 0/0 | 0 |
| clippedBoardTexts | 0/0 | 4/1 | 0 |
| clippedBoardControls | 0/0 | 4/1 | 0 |
| smallestRenderedBoardFont | 0/0 | 6/2 | 0 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-p5-identities/`에 있다. 원장 SHA256 `b4c8e805b79dea0d4b8ebf50b1cd62a656ea6f38438ac158d7e071a619bcc6d0`.

## 색·재질 보존을 포함한 새 3게임 최종

| 지표 | 개선 사례/게임 | 악화 사례/게임 | 측정 대상 밖 사례 |
|---|---:|---:|---:|
| wholeBoardInsideViewport | 0/0 | 0/0 | 0 |
| wordSplits | 0/0 | 0/0 | 0 |
| kindTitles | 0/0 | 0/0 | 0 |
| questionStatuses | 0/0 | 0/0 | 0 |
| repeatedChips | 4/1 | 0/0 | 0 |
| nonApplicableUnknown | 0/0 | 0/0 | 0 |
| fixedTextClipping | 0/0 | 0/0 | 0 |
| reachableTextClipping | 0/0 | 8/2 | 0 |
| firstScreenContent | 8/2 | 0/0 | 0 |
| blankFaceRatio | 4/1 | 4/1 | 0 |
| coreExposed | 0/0 | 0/0 | 0 |
| horizontalHiddenWidth | 0/0 | 4/1 | 0 |
| clippedBoards | 0/0 | 0/0 | 0 |
| clippedBoardTexts | 0/0 | 4/1 | 0 |
| clippedBoardControls | 0/0 | 4/1 | 0 |
| smallestRenderedBoardFont | 0/0 | 6/2 | 0 |

원시 사각형·캡처·원본 ID·메모 정정은 private `fresh-ui/supervisor-p5-color/`에 있다. 원장 SHA256 `da7a57808b8da19cd9c104b1853366c4ac34124d5beee04c1c4af842b7aa1ec8`.

티켓 최종 독립 검산 원장에 실물 핀 설명을 완성한 후 다시 추출했다. 최초 화면 계측에 사용된 6개의 원본·같은 실물·속성별 맞은 값 목록과 최종 추출 결과가 정확히 같았다. private `fresh-ui/final-graded-inputs/same-qualified-facts.json`에 두 시점의 원본·분모 해시를 함께 보존했다.

## 첫 화면을 보고 되놓을 때

킹도미노에서는 가운데 성과 지형·왕관 수를 읽을 수 있다. 같은 화면에 왕관 수가 물음표인 칸이 두 개 있으며, 붙은 두 반쪽의 경계와 다른 도미노 사이의 경계도 축소하면 구분하기 어렵다. 티켓 지도는 전체 지도가 한 화면에 들어오지만 첫 화면의 노란 도시 점에는 이름이 보이지 않는다. 두 도시 이름을 알고 있어도 어느 점에서 시작할지 그림만으로 고르기 어렵다. 윙스팬에서는 개별 카드 이름 일부가 말줄임되고 서식지 줄 끝의 알 표시를 특정 새에 대응시킬 수 없다. 이 관찰은 동일 저장본의 화면 재생이며 사진 정답 채점을 바꾸지 않았다.

다음 파일은 private `goal-extension-20261118/fresh-ui/` 아래에 있다.

- `supervisor-existing-six/after/captures/existing-kingdomino-B-Chrome-390-reopened-top0-screen1.png` SHA256 `ecef7701e199a18a4af3cd7e0d8723043a240fc2c6392b676fb4342110b0c0d5`

- `supervisor-new-six/after/captures/ticket-compact-B-Chrome-390-reopened-top0-screen1.png` SHA256 `4e2f8696d17845de07a24648f9c5cac203dde55fec6ef0fccf133d7cebbe9543`

- `supervisor-habitat-six/after/captures/existing-wingspan-B-WebKit-390-reopened-top0-screen1.png` SHA256 `95343174c9b3e22ab5d3961fd829a8a037119180a2d4d7a7514eb3726abf4a53`
