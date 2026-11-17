# 새 3게임 — 판독 전 표시 선언

**VERIFIED:** 기준 `b536e0c`에서 사진·판독 결과를 보지 않고 3게임의 계약 **12종류 전체**를 검토·작성했다. 집중 검사 **7/7 PASS**, 실패·skip 0. 전체 테스트·빌드·bc68514 표시 손실 비교·실제 사진 실행은 감독 범위이며 이 문서의 통과 근거에 포함하지 않는다. 새 provider/paid/app job/키/사진 접근 및 commit/deploy는 0이다.

공식 자료와 기존 계약으로 identity를 3종류, category를 5종류에 선언했다. 나머지는 이유 있는 빈 배열이다. **새 subtype N/A는 0**이다. 현재 계약으로 입증되지 않은 비적용 필드를 감추지 않는다. 전체 배포 초안은 117게임/421종류, identity20/category260/subtype1이며 기존 Machi subtype 한 건은 변경하지 않았다. 전체 생성 목록은 [declarations-list.json](declarations-list.json), 실제 출처·미선언 사유는 [authoring JSON](../../tools/readouts/component-presentation.source.json)의 해당 12행 provenance에 있다.

| 게임 / component ID | identityPropertyIds | categoryPropertyIds | 빈 선언·남은 한계 |
|---|---|---|---|
| ticket-to-ride / map | [] | [] | 전체 지도와 도시/노선 관측이 한 계약에 섞임. cityLabel 하나를 전체 지도 정체성으로 승격하지 않음. |
| ticket-to-ride / trains | [] | [trainColor] | 색별 열차 세트의 범주만. 개별 이름·일련번호 없으며 owner는 수동 유지. |
| ticket-to-ride / cards | [trainType] | [] | 기존 색·기관차 필드로 카드 유형 식별. 독립 category 필드는 없음. |
| ticket-to-ride / tickets | [] | [] | 도시 두 개+점수의 복합 정체성. 우선순위 배열을 복합 제목으로 오용하지 않으며 기존 startCity/endCity/printedPoints 표시 경로 유지. |
| ticket-to-ride / score | [] | [] | trackValue는 상태, observedColor는 외관. 인물 소유·정체성 추정하지 않음. |
| wingspan / birds | [printedName] | [] | 공식 카드 도해의 Name 대응. habitat/cardArea는 수동이며 visible category 필드가 없음. |
| wingspan / eggs | [] | [] | 이름/정체성 필드 없음. 장식색·수동 targetBird를 정체성으로 승격하지 않음. |
| wingspan / food | [foodSymbol] | [itemType] | 먹이 기호 식별과 토큰/주사위 물리 범주를 분리. 주사위 숨은 면은 추론하지 않음. |
| wingspan / goals | [] | [goalType] | 이름 있는 보너스 카드와 그림 목표 타일의 혼합 계약. 범용 printedName 정체성을 강제하지 않음. |
| wingspan / actions | [] | [] | 큐브의 외관색과 수동 zone/owner뿐. 개별 이름·기능 subtype 필드 없음. |
| kingdomino / dominoes | [] | [firstTerrain, secondTerrain] | 두 절반의 지형 범주. crowns는 수치로 유지. 번호는 반대 면인데 현 계약 tileNumber는 faceOnly이므로 숨은 번호 정체성 요구를 만들지 않음. |
| kingdomino / markers | [] | [markerType] | 성/왕 말의 범주만. 이름·serial 없고 selectedRow/owner는 수동 유지. |

각 행에는 subtype 미선언 이유도 있다. 특히 Wingspan `selectedSide`는 일반적인 ‘선택한 목표 면’ 필드라, 공식 목표판의 양면 설명만으로 보너스 카드 관측에서 그 필드를 항상 비해당이라 단정하지 않았다. Kingdomino의 `face`는 어느 물리 면이 번호면인지 지정하지 않으며 `tileNumber.faceOnly` 문제를 이 표시 데이터 작업으로 우회하지 않는다. 계약 변경이나 복합 정체성 formatter가 필요한 부분은 이번 범위 밖이다. 강제 마스킹/원값 수정 대신 현재 literal/unknown을 남겼다.

## 공식 근거와 판본

- [Days of Wonder 기본 게임 페이지](https://www.daysofwonder.com/game/ticket-to-ride/)의 **Old Rules All** → [공식 ZIP](https://cdn.svc.asmodee.net/production-daysofwonder/uploads/2025/07/old_rules_TTR_USA.zip), 내부 `7201-T2R-Rules-EN-20240423_LOWRES.pdf` p2 Components/Setup, p3 Train Car Cards, p4 Destination Tickets를 직접 읽었다. 현재 33티켓 개정판을 기존 북미 기본판의 30티켓 자료 대신 쓰지 않았다. 각 행에 짧은 section/quote pointer와 영문 PDF SHA가 있다. 수량/팩을 변경한 것은 아니다.
- [Blue Orange 기본 Kingdomino PDF](https://blueorangegames.eu/wp-content/uploads/2023/04/Kingdomino-Rules-EN.pdf) p2 Contents/Set-up, p3 Connection rules/End of game를 직접 읽었다. 2016 base의 2023 호스팅 파일이며 New Edition/거인 확장 자료가 아니다. PDF의 번호면/지형면 구분을 계약의 front/back 의미로 임의 변환하지 않았다.
- [Stonemaier 규칙 페이지](https://stonemaiergames.com/games/wingspan/rules/)가 직접 연결하는 [공식 Rulepop](https://wingspan.rulepop.com/)의 `#bird-cards`, `#food`, `#gain-food`, `#eggs`, `#bonus-cards`, `#scoring-goals`, `#action-cubes`를 읽었다. HTML은 페이지가 없어 `page:null`과 실제 section/짧은 quote pointer를 기록했다. 통합 참고서의 확장 전용 능력·먹이·주사위를 base 선언에 넣지 않았다. 알 장식색의 보강은 [공식 상점 구성물 설명](https://store.stonemaiergames.com/products/wingspan)이다.

공식 원문은 `/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/declarations/`에 보존했다. Python 다운로드의 인증서 오류는 별도 로그에 남겼고, 시스템 curl로 공식 자료를 보존했다. 웹 도구에서 Wingspan 출판사 페이지의 502가 있었지만 curl의 공식 HTML과 그 안의 Rulepop 링크를 직접 확인했다. 다른 웹사이트의 재서술이나 사진을 정책 근거로 쓰지 않았다.

| 공식 원문 | SHA256 |
|---|---|
| DOW ZIP의 영문 기본 룰북 PDF | 05b9ef696c91e2115cc9e92b4509e0535cbe63b6714c406e909a1de35dba1961 |
| Kingdomino PDF | 8e88ea26dbf94a9fae943c9011f451dc936c04273f1b5559dcdd75b85f5c40b0 |
| Wingspan Rulepop HTML | 3a73b87dbb08360f5c15d812567bf8f742a595b6db9e95d41ccb8e40c15efccf |

기존 생성기는 override 행의 ruleId 이름을 `explicit-user-invariant-20261117`로 고정한다. 그 코드는 허용 범위 밖이라 변경하지 않았다. 이번 12행은 실제 `provenance.kind:official-material-declaration`와 공식 URL/section을 통해 기존 사용자 명시 2행과 구분한다. 기존 태그를 새 공식 근거의 사용자 직접 발언이라고 해석하면 안 된다.

## 재사용 API·생성·검증

API 변경은 없다. `shared/readouts/componentPresentation.ts`의 `componentPresentation(pack, componentId)` / `displayNonApplicablePropertyIds(decl, effectiveValues)`와 기존 exact pack/version/game/edition/sourceSHA/schema lookup·selected-game browser alias를 그대로 재사용한다. readout/catalog/schema/profile/판정/요청·owner 경계는 변경하지 않았다.

```sh
python3 tools/readouts/generate.py --presentation-only --report-dir /private/tmp/kb-new-games-declaration-report
npx tsx --test tests/component-presentation.test.ts
```

생성기의 `generated-list.json`을 본 폴더 `declarations-list.json`에 그대로 보존했다. 기존 테스트의 최신 report 비교 경로만 이 파일로 갱신했다. 두 격리 재생성의 generated/report bytes가 서로 및 현재 저장 산출물과 동일하다. 테스트는 117/421 필드·evidence pointer/SHA, 모든 exact pin 불일치, subtype exact/unknown 정책, 새 12종류 coverage/공식 pointer, 원값/수동 null·0 보존과 새 비적용 없음까지 검사한다.

기준과 직접 대조하여 다른 **114게임의 생성 정의가 동일**함을 확인했다. 공유 authoring 파일의 SHA가 evidence와 input manifest에 전파되는 부분만 정규화했다. 그 SHA 전파를 숨기거나 예전 SHA를 쓰지 않는다. 기존 authoring 2행과 draftRules는 deep-equal이다. 핵심 catalog/helper/생성기/runtime/120 photo 정의를 포함한 **보호 19파일은 전부 byte 동일**이다. 초기 동결 전 비교본은 `/private/tmp/kb-new-games-declaration-before/`에 보존했다. 범위 밖 소스/타인 변경은 수정하지 않았다.

**FROZEN:** 코드·선언·테스트 쓰기 종료. callable helper와 새 데이터의 SHA는 다음과 같다. 감독의 사진 호출/결과를 보고 선언을 다시 맞추지 않는다.

| 경로 | SHA256 |
|---|---|
| tools/readouts/component-presentation.source.json | 05224b04c7235a53ae846d2a93c027e8d063e14b4f5332cdb21fd92c20b8ffa0 |
| shared/readouts/component-presentation.generated.json | 1888a4dc40d8573470b7afe39f073c7cf4789dd6e9a9dbc19fb8397dbdbde82f |
| shared/readouts/componentPresentation.ts (변경 없음) | e839a2a2eddb12d2326a7b9ee4698603f91f66e970d18ec7ffd28f275923ac17 |
| tests/component-presentation.test.ts | 3688eec96b295b7c6f5ba50c306624751f63c77a379e9d25d793cfe572893f6f |
| docs/new-games-trial-20261117/declarations-list.json | 18741842e84fedc4dac405766634c245dcb7addff4ae1fd28856d2e7d4046967 |
