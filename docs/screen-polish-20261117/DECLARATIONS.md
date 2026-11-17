# 분류 색·짧은 이름 선언과 이전 목록 이동

**VERIFIED:** 표시 전용 `categoryColors`를 선택 속성으로 추가했다. 공통 형태는 `Record<propertyId, Record<literal, {color,label}>>`이며 알려진 정확한 literal만 표시 팔레트·짧은 한글 이름으로 연결한다. 미선언·unknown·manual null·다른 대소문자나 공백 값에 대한 추측은 하지 않는다. 이름 선언20/명시없음9/미선언392, 기존 parts와 subtype 경계는 유지한다.

현재 작성한 것은 Kingdomino `dominoes`의 `firstTerrain`과 `secondTerrain` 두 속성뿐이다. 각17개의 정확한 literal을 같은 여섯 분류에 연결한다. 다른420종류의 팔레트는 미선언 상태다.

| 정확한 literal | 짧은 이름 | 표시 색 |
|---|---|---|
| `wheat field`, `wheat fields`, `밀밭` | 밀밭 | `#E8C45A` |
| `forest`, `forests`, `숲` | 숲 | `#397450` |
| `lake`, `lakes`, `호수` | 호수 | `#5A9FCC` |
| `grasslands`, `초원` | 초원 | `#96BE69` |
| `swamp`, `swamps`, `늪` | 늪 | `#A68B67` |
| `mine`, `mines`, `광산` | 광산 | `#73747C` |

기준 분류는 출판사가 유지·검증하는 [공식 Dized Kingdomino](https://rules.dized.com/game/LoWHRItcSqy8wcg0LA1VJg/kingdomino)의 [Terrain](https://rules.dized.com/game/LoWHRItcSqy8wcg0LA1VJg/YI1iXw6zQYK5oAEj9SPokw/terrain) 및 [Terrain Count](https://rules.dized.com/game/LoWHRItcSqy8wcg0LA1VJg/i18RR3BMT2-zhcJoKCHz0A/U3M_rzBxRtqlmsHU9R0sOw/terrain-count)에서 직접 확인했다. 영어 단·복수는 해당 원문을 쓰며 한글은 명시적으로 작성한 번역이다. HEX는 이 분류를 구별하기 위한 제품 표시 팔레트이며 실물색의 측정값이 아니다. 기존2016 PDF 도입부의 mountains/villages/gardens 표현을 다른 지형의 별칭으로 연결하지 않았다. 사진·저장 응답·판독 결과는 선언 근거로 열거나 사용하지 않았다.

`wheat`, `grassland`, `water`, `Forest` 같은 미작성 표현은 중립 표시를 유지한다. 출력에 맞춰 별칭을 더하지 않았으며 현재 측정에서 실제 exact-value 적용 범위를 그대로 드러낸다.

생성기는 선언된 visible text/enum 분류 속성만 허용한다. text literal은 속성별 공식 URL·section·정확한 key 목록을 authoring에 요구하고, enum은 기존 계약의 정확한 option 값과 대조한다. 색은 `#RRGGBB`, 한글 이름은1~6음절이며 임의 CSS·URL·빈 이름·원형객체 예약 key를 거절한다. 테스트에서는 기존 Wyrmspan `resourceType` enum을 격리 검증 입력으로만 사용하고 제품 팔레트는 만들지 않았다.

이전 [선언 목록 경로](../general-usefulness-20261117/declarations-list.json)는 **283,761byte** 원본을 다음 private 경로에 byte 동일하게 보존한 뒤 작은 경로·SHA 포인터로 바꿨다.

```text
/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/declarations/previous-declarations-list.json
SHA256 a130d9c873c3cf22db31fafcb041be23630314aee31021b1e51e969116d02320
```

새 전체 report도 private의 `declarations/current/generated-list.json`에 둔다. portable 테스트는 private 파일을 읽지 않는다. 격리 재생성2회의 report bytes를 비교하고 현재 report의 고정 SHA `77e785aa85aabd5fe958044cdfc009c9b9164fdf701a7e15d7e862bad13fafeb`와 대조한다. 제품 생성 JSON·기존 exact pin 및 protected catalog/contract/runtime 보존 검사도 유지한다.

**VERIFIED:** 아래 관련 검사 **15/15 PASS**, 실패·취소·skip0. selected-game payload에 색 선언이 같은 내용으로 전달되며 기존 구판·불일치 payload 경계도 통과했다. 전체 테스트/build와 실제 화면 결과는 감독의 통합 근거 범위다.

```sh
npx tsx --test tests/component-presentation.test.ts tests/component-presentation-client.test.ts
```
