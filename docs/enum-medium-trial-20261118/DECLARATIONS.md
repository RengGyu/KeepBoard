# 호출 전 지형 값 선언과 이전 표시 호환

**VERIFIED:** 기준 `b8c351c`의 기존 Kingdomino 지형 색 선언 두 속성에만 `allowedValues`를 추가했다. 다른 게임·종류·속성의 값 목록은 확장하지 않았다. 목록 근거는 이전에 직접 확인한 [출판사 검증 Dized Terrain Count](https://rules.dized.com/game/LoWHRItcSqy8wcg0LA1VJg/i18RR3BMT2-zhcJoKCHz0A/U3M_rzBxRtqlmsHU9R0sOw/terrain-count)와 기존 계약이다. 사진·모델 출력·저장 결과를 근거로 쓰지 않았다.

`firstTerrain` / `secondTerrain`의 정규값은 각각 다음6개다. 기존 공식 원문의 표현을 쓰며 팔레트 key와 정확히 같다.

```json
["wheat field", "forest", "lake", "grasslands", "swamp", "mine"]
```

기존17개 literal의 표시를 유지하기 위해 정규 팔레트와 `categoryColorAliases`를 분리했다. 속성당 정규6개·호환별칭11개이며, 별칭은 요청 허용값에 들어가지 않는다.

| 정규값 | 기존 exact 표시 별칭 | 유지한 표시 |
|---|---|---|
| `wheat field` | `wheat fields`, `밀밭` | 밀밭 / `#E8C45A` |
| `forest` | `forests`, `숲` | 숲 / `#397450` |
| `lake` | `lakes`, `호수` | 호수 / `#5A9FCC` |
| `grasslands` | `초원` | 초원 / `#96BE69` |
| `swamp` | `swamps`, `늪` | 늪 / `#A68B67` |
| `mine` | `mines`, `광산` | 광산 / `#73747C` |

`resolveCategoryColor(decl, propertyId, literal)`은 exact 정규 key 또는 한 단계 exact 별칭으로 표시만 찾는다. 공백 제거·대소문자 변환·유사어 추론·원값 덮어쓰기는 없다. 별칭의 원문은 카드의 rawText·literal metadata와 저장 값에 그대로 남는다. 미선언·미등록값·manual null·뒷면 우선 동작도 유지한다. 기존 selected-game adapter를 재사용하므로 browser alias 파일을 새로 바꾸지 않았다.

생성기는 허용값의 비어있음·중복·기존 visible 분류 도메인, 정규 팔레트 key와의 집합 일치를 검사한다. 별칭은 기존 표시호환 근거 SHA·정확한 key 목록과 정규 target을 요구하며 순환/연쇄·정규 key 중복을 거절한다. 요청 schema/compiler는 별도 작업자 범위다. 표시 별칭을 요청 enum으로 쓰는 것은 허용하지 않는다.

## 번호 미확인과 면 의미

**VERIFIED:** 계약의 `face`는 `front`/`back`을 앞면/뒷면으로만 설명한다. 지형면/번호면 대응은 지정하지 않았고 지형·왕관·`tileNumber` 모두 `faceOnly:true`다. 공통 `observationPropertyApplicable`는 `faceOnly`를 front-only로 처리한다. 공식 룰북은 지형면과 반대편 번호면을 구분한다.

따라서 현재 `front`에서 번호를 비해당으로 선언하려면 보호된 면 의미를 바꿔야 한다. **새 tileNumber N/A는 추가하지 않았다.** 합성 검사에서 지형·왕관을 알고 `tileNumber`만 요청 미상일 때 배지1개가 해당 번호임을 확인했다. 실제 화면의 특정 ‘미확인1’ 원인을 결과 접근 없이 독립 확인한 것은 아니다. 읽힌 지형만으로 숨은 번호를 추론하거나 face를 다시 정의하지 않는다.

## 직접 검증

관련 검사 **24/24 PASS**, 실패·취소·skip0. 정확한 구형17 literal × 두 속성의 **34/34 label/color**가 동결 전 팔레트와 같다. 실제 공통 renderer에서도 구형 별칭·raw 저장값 유지, 수동 null, 미등록값, 번호 미상 보존을 검사했다. selected-game payload와 실제 Vite 별칭의 resolver·정규 목록 전달도 통과했다.

격리 재생성2회의 생성물·보고서 bytes가 같고 현재 제품 JSON과 동일하다. 새 보고서 SHA는 `92860e6d717e337c5f1cfd4633e718288bcb7e11fca850781140ec76f6d442d3`다. 기존 exact pin/contract/runtime 보존 검사도 유지한다. 전체 테스트·빌드·실제 호출 및 화면 검증은 감독 범위다.

```sh
npx tsx --test tests/component-presentation.test.ts tests/component-presentation-client.test.ts tests/category-face-color.test.ts tests/compact-parts.test.ts
```

큰 전후 정의·생성 보고서·34개 직접 비교 행은 `/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/declarations/`에 보존한다. portable 검사는 private 경로를 읽지 않는다. 기준 이전 팔레트 생성물 SHA는 `65a6a9e79aa561e93fe16b7fb8c2a029fc5121de8f9c1d089468e6adb00a01f3`다.
