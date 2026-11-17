# 호출 전 감사와 저장본 재생

기준 b8c351c, 동일2107사례·caseSHA `c0a2180740e144947083ef7a6ef14966ca66881b9911b29d2cb668f03edc8411`. 사진/판독 정확도 점수가 아닌 공통 압축 면의 고정 입력 감사다.

| 지표 | 전 / 후 | 악화 사례 / 게임 | 개선 사례 / 게임 |
|---|---:|---:|---:|
| knownButNoDisplayedValue | 18 / 18 | 0 / 0 | 0 / 0 |
| knownButEmpty | 0 / 0 | 0 / 0 | 0 / 0 |
| nameUnknownOnly | 4 / 4 | 0 / 0 | 0 / 0 |
| backAsUnknown | 0 / 0 | 0 / 0 | 0 / 0 |
| declaredIdentityNotTitle | 0 / 0 | 0 / 0 | 0 / 0 |
| nonApplicableUnknownIds | 0 / 0 | 0 / 0 | 0 / 0 |
| categoryShownWithKnownIdentity | 0 / 0 | 0 / 0 | 0 / 0 |
| declaredNoIdentityNameUnknown | 0 / 0 | 0 / 0 | 0 / 0 |
| partKnownNotDisplayedIds | 0 / 0 | 0 / 0 | 0 / 0 |

기존22+개발자료12의34조건을 같은v1.10으로 전후 재생했다. 별도 이전봉인Calico1까지 총35조건에서 모든 count·page·core exposure·first-screen ratio·blank area·color application·border 지표가 정확히 같았다. 각 지표의 악화0사례/0게임·개선0사례/0게임이며 순증감으로 상쇄하지 않았다. 원결과 화면만 GET으로 열었고 쓰기 시도0이다. 개발 Vite의 알려진 HMR-close 소음만 각각1건, 제품 pageerror는0이었다. 실제Chrome 측정 fixture91/91, 원사진·메모·high응답/기존저장본63 SHA 불변, 고정9회귀 원값/슬롯/회원/기준 유지다.

킹도미노 기존저장본의 미확인1은 clean23타일·oblique10타일 모두 `tileNumber`였다. 면 의미를 바꾸지 않고 제외할 수 없어 이번에는 유지했다. [공식 선언과 계약 한계](DECLARATIONS.md).

원시측정·140캡처·전후JSON·감사 비교는 `/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/`에 보존한다. 화면 지표 고정 항목 각각의 전후 값과 같은0/0 양방향 수는 최종 측정표에 함께 적는다.
