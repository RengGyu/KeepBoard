# 호출 전 무료 감사

VERIFIED — bc68514 원본 selector/renderer를 private loader로 불러 현재와 동일한 2,107개 입력을 비교했다. knownButNoDisplayedValue와 knownButEmpty의 악화는 각각 **0사례/0게임**이다. 호출·결과 전의 검사이며 새 사진 정확도 근거가 아니다.

| 합성 지표 | 총수 bc68514→현재 | 악화 사례 / 게임 | 개선 사례 / 게임 |
|---|---:|---:|---:|
| knownButNoDisplayedValue | 100→18 | 0 / 0 | 82 / 28 |
| knownButEmpty | 75→0 | 0 / 0 | 75 / 22 |
| nameUnknownOnly | 9→4 | 0 / 0 | 5 / 5 |
| backAsUnknown | 0→0 | 0 / 0 | 0 / 0 |
| declaredIdentityNotTitle | 36→0 | 0 / 0 | 36 / 16 |
| nonApplicableUnknownIds | 2→0 | 0 / 0 | 2 / 1 |
| categoryShownWithKnownIdentity | 34→0 | 0 / 0 | 34 / 15 |

117계약·421종류×5+기존 N/A2사례. 현재 선언 identity20종류, 미선언401종류×5=2,005사례는 동결 bc68514 oracle과 제목/칩/숫자/뒷면/unknown 직접 비교도 통과했다. 이름 계열 보조값은 유지하고 secondary printedName의 잘린 라벨만 생략한다. 선언 의미·사진별 기대값을 결과에 맞춰 수정하지 않는다.

같은11저장본×2방향(390×844/844×390), Google Chrome157.0.8103.38, DSF2. 기준 b536e0c의 검증된25소스핀과 최종22원시측정·캡처를 전 상태로 재사용했다. 이번도 metrics1.5이며 정확 qualified 표시 적용성 메타데이터를 전달했다.

| 화면 지표 | 총수 전→후 | 악화 화면 / 게임 | 개선 화면 / 게임 |
|---|---:|---:|---:|
| wordSplit | 0→0 | 0 / 0 | 0 / 0 |
| kindAsCardTitle | 0→0 | 0 / 0 | 0 / 0 |
| questionLikeVisibleTotal | 0→0 | 0 / 0 | 0 / 0 |
| chipRepetitions | 60→60 | 0 / 0 | 0 / 0 |
| nonApplicableUnknown | 0→0 | 0 / 0 | 0 / 0 |
| nameOverflow | 0→0 | 0 / 0 | 0 / 0 |
| valueOverflow | 0→0 | 0 / 0 | 0 / 0 |
| emptyFaces | 124→124 | 0 / 0 | 0 / 0 |
| chipPaddingOverflow | 0→0 | 0 / 0 | 0 / 0 |
| pageHeight | 28717→28717 | 0 / 0 | 0 / 0 |

페이지 높이는22조건 합계이며 원시 파일에는 각 조건의 px가 있다. 사진 재촬영 안내는 행동 요구 예외로 분리된다. 일반 원실물 편집 버튼 수를 행동 요구로 오인하지 않는다. 최초 캡처는 N/A 메타데이터 전달 누락이 있어 별도 보존하고, 정확한 메타데이터를 전달하여22조건 전체를 다시 측정했다. 제품 수정은 없었다.

보호334파일·원11저장본 SHA 불변. root focused10/10(공통9+미선언oracle1), 선언7/7 PASS. 전체 npm test/build는 마감 게이트로 별도 기록하며 이 문서의 집중 검사만으로 완료를 주장하지 않는다.

원시 근거: `/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/{audit,regression}`. audit-baseline-pins.json에 bc68514 실제 로드 두 파일 SHA가 있고 audit-comparison.json은 동일 inputSHA를 확인한다. regression/before-origin.json·ui-comparison.json과 전후 캡처를 보존한다. 이전22사진 재생 서버는 provider 차단 상태이며 이번6장 실제 앱 시험과 분리한다. 사진·캡처·키는 Git에 넣지 않는다.
