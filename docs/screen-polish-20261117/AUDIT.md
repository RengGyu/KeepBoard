# 2,107개 고정 압축 면 감사

같은 입력과 caseSHA를 유지한 실제 selector + SSR 비교다. 픽셀·새 사진 판독 정확도 감사와 구분한다.

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| knownButEmpty | 0→0 | 0/0 | 0/0 |
| nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| backAsUnknown | 0→0 | 0/0 | 0/0 |
| declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |

알려진 값 무표시18사례와 이름미확인만 남음4사례는 전후 같은 기존 한계다. 이번 라운드로 악화한 사례는 없다.

caseSHA `c0a2180740e144947083ef7a6ef14966ca66881b9911b29d2cb668f03edc8411`. 원시 자료 `/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/audit/`, 비교 `/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/audit-comparison-final.json`. 결과 후 채점기·합성 입력값을 바꾸지 않았다.
