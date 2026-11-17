# 압축 면 감사 — 2,107 동일 입력

기준3c56605의 동결값·caseSHA를 유지했다. 새 두 항목은 최종 명시 선언을 수정 전 SSR 텍스트·known/shown ID에도 똑같이 적용해 비교했다. 원 JSON은 수정하지 않았다. source/schema/profile/판독·판정 입력은 고정했으며 표시 선언 helper/types/generated만 변경 허용 대상이다.

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| knownButNoDisplayedValue | 18 → 18 | 0/0 | 0/0 |
| knownButEmpty | 0 → 0 | 0/0 | 0/0 |
| nameUnknownOnly | 4 → 4 | 0/0 | 0/0 |
| backAsUnknown | 0 → 0 | 0/0 | 0/0 |
| declaredIdentityNotTitle | 0 → 0 | 0/0 | 0/0 |
| nonApplicableUnknownIds | 0 → 0 | 0/0 | 0/0 |
| categoryShownWithKnownIdentity | 0 → 0 | 0/0 | 0/0 |
| declaredNoIdentityNameUnknown | 9 → 0 | 0/0 | 9/3 |
| partKnownNotDisplayedIds | 3 → 0 | 0/0 | 3/1 |

알려진 값 무표시18사례와 이름 미확인만 남음4사례는 기존 한계로 남는다. 전후 모두 같은 사례이며 이번 개선으로 악화하지 않았다. 새 parts의 known 속성 누락과 선언상 이름 없음의 이름 미확인은 최종0이다. 합성 SSR 감사는 실제 사진 정확도나 픽셀 가독성 점수가 아니다.

- caseSHA: `c0a2180740e144947083ef7a6ef14966ca66881b9911b29d2cb668f03edc8411`
- 원시 전후: `/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/audit/before.json`, `audit/final.json`
- 양방향 비교: `/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/audit-comparison-final.json`
