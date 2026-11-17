# 표시 선언 — 이름의 비해당과 실물 내부 부분

**VERIFIED:** 표시 선언만 변경했다. 이름 선언의 생략과 명시적 빈 배열을 분리하고, 한 실물 안의 부분을 기존 속성 ID로 묶었다. 관련 검사 **13/13 PASS**, 실패·skip 0. 전체 테스트·빌드·실제 화면과 저장 검증은 감독의 통합 근거에 별도로 기록한다.

| `identityPropertyIds` | 의미 | 공통 표시 정책 |
|---|---|---|
| 속성 없음 | 이름 정책 미선언 | 기존 이름·일반 원문 fallback 유지 |
| `[]` | 이름 정체성 없음이 명시됨 | 호출자가 전달한 이름 계열 속성은 표시에서 비해당 |
| 하나 이상 | 이름 정체성 선언 | 배열 순서대로 식별 속성 선택 |

이전 생성물의 빈 배열을 일괄적으로 ‘이름 없음’으로 해석하지 않았다. 기존 profile에서 이름을 추출하지 못한 **392종류는 속성을 생략**했다. authoring JSON에 실제로 작성된 빈 배열 **9종류만 명시적 없음**이며, 기존 이름 속성 선언 **20종류**는 유지한다. identity 미선언은113게임에 남고, 전 정책이 미선언인 게임12종도 별도 목록으로 보존했다. category 선언은260종류, subtype 선언은 기존1종류다. 이 수치는 인식 정확도나 규칙 완성도가 아니다. 전체 목록은 [declarations-list.json](declarations-list.json)에 있다. 예전 호출 전 보고서는 변경하지 않았다.

`presentationIdentityState(decl)`은 `undeclared` / `none` / `declared`를 돌려준다. `displayNonApplicablePropertyIds(decl, effectiveValues, namePropertyIds)`의 선택적 세 번째 인수는 이름 계열의 정확한 속성 ID다. 명시적 `[]`에서만 이 ID를 비해당 목록에 더하며 기존 known subtype의 exact literal 규칙과 합친다. 원 effective 값·manual null·0을 수정하지 않는다. category만 선언된 미선언 종류에 새 이름 정책을 적용하지 않는다.

`parts`는 `{id,label,categoryPropertyIds,numericPropertyIds}` 배열이다. 현재 Kingdomino `dominoes`에만 다음을 작성했으며 selector나 generator에 게임 분기를 만들지 않았다.

| 부분 | 분류 | 숫자 |
|---|---|---|
| `first` / 첫 절반 | `firstTerrain` | `firstCrowns` |
| `second` / 둘째 절반 | `secondTerrain` | `secondCrowns` |

근거는 기존 계약의 ‘첫 절반/둘째 절반’ 필드와 기존 공식 룰북의 두 territory squares다. 기존 authoring의 공식 URL·페이지·SHA를 재사용했다. 추가 사진이나 판독 결과를 선언 근거로 사용하지 않았다. 표시 부분은 baseline 동결 뒤 작성했으므로 기존 pre-call 선언과 작성 시점을 구분했다. 번호면/front-back 계약이나 숨은 번호는 바꾸지 않았다.

생성기는 부분 ID·라벨, visible 속성 존재, 부모 category 선언과의 일치, integer 숫자 타입, 부분 간 중복과 identity 중복을 검증한다. 검사에서는 실제 선언 입력을 격리 복사한 뒤 잘못된 속성·분류·숫자·중복 회원·부분 ID·빈 라벨을 넣어 거절을 확인했다. 두 번의 격리 재생성은 생성 JSON 및 새 목록과 byte 동일하며, exact pack/version/game/edition/sourceSHA/schema 경계와 catalog/contract/runtime 원본 보존 검사가 통과했다.

```sh
python3 tools/readouts/generate.py --presentation-only --report-dir /private/tmp/kb-general-declarations-final
npx tsx --test tests/component-presentation.test.ts tests/component-presentation-client.test.ts
```

새 목록은 위 report-dir의 `generated-list.json`을 이름만 바꿔 보존했다. 생성기·선언·테스트 변경은 제품 표시 범위이며 판독/schema/profile/판정/저장 데이터 변경은 없다.
