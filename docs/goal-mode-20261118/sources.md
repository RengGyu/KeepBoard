# 공식 자료 대조 — P4·P6·P7

**VERIFIED · 2026-11-18.** 아래는 공식 문서와 현재 계약의 대조다. 제품·요청·표시 선언 수정과 모델 호출은 0회다. 앞선 사진 수집으로 공개 사진은 보았지만 판독 결과는 보지 않았다. P7의 근거에는 갤러리 사진·모델 응답을 쓰지 않았다. P5 후보는 과거 120종 판독에 포함돼 있으므로 ‘미시험 게임’으로 재명명하지 않는다.

## P4 — 킹도미노 면

[Blue Orange 기본판 영문 PDF](https://blueorangegames.eu/wp-content/uploads/2023/04/Kingdomino-Rules-EN.pdf) **인쇄 p2** Contents의 짧은 원문은 **“1 landscape side, 1 numbered side”**다. 같은 쪽 Set-up A와 도해는 번호로 정렬한 뒤 뒤집어 지형면을 보이는 순서를 명시한다. 페이지 전체 렌더와 도해를 직접 확인했다. 2016 기본판의 출판사 2023 호스팅 파일이며 New Edition·Origins·Queendomino가 아니다.

**VERIFIED:** 번호면과 지형면은 반대 면이다. **사용자가 이번에 정한 계약 관례**로 지형면=`front`, 번호면=`back`을 선언하면 `front`의 `tileNumber`는 비해당이다. 역방향의 두 지형·왕관도 번호면에 보이지 않는다. 공식 문서 자체가 앱의 `front/back` 영단어를 정의한 것은 아니므로 이 앱 관례와 물리 근거를 구분한다. 현재 [Kingdomino 계약](../../shared/readouts/contracts/kingdomino.ts)의 기존 `face`만으로 이 관례가 이미 구현됐다고 주장하지 않는다.

## P6 — 봉인 사진의 판본과 관계

| 봉인 사진 | 공식 근거 / 현재 자산 | 판정과 한계 |
|---|---|---|
| `p6-kingdomino` | 위 Blue Orange p2–3: 기본 5×5, 두 칸 도미노·접촉 / 현재 `base` 계약 | 사진의 기본 도미노·성 형상과 5×5 관계가 해당 범위다. 모서리 일부는 사진 밖이다. 번호면·가려진 값은 추론하지 않는다. |
| `p6-wingspan` | [출판사 규칙 페이지](https://stonemaiergames.com/games/wingspan/rules/)가 연결하는 [공식 Rulepop](https://wingspan.rulepop.com/#player-mat)의 Player Mat·Bird Cards·Eggs·Action Cubes | 기본 개인판의 숲/초원/습지 줄, 카드 이름, 카드 위 알의 관계를 지원한다. HTML은 확장도 합쳐 보여 주므로 nectar·hummingbird·확장 판 조작은 제외한다. 봉인 사진의 기본판 줄만 쓴다. 먹이통이 이 사진에 보인다고 주장하지 않는다. |
| `p6-ticket-to-ride` | [공식 현재 게임 페이지](https://www.daysofwonder.com/game/ticket-to-ride/) → [2025 영문 PDF](https://cdn.svc.asmodee.net/production-daysofwonder/uploads/2025/07/7201N_TICKET2RIDEV2_RULES_EN_20250425_WEB.pdf) p2 지도·p3 노선 / 현재 `board.json` `network.sourceNote`는 공식 **2025** 기본 지도를 명시 | 봉인 사진은 USA refresh다. 현재 자산과 아래 선택 노선의 끝점·길이·병렬 관계가 맞는다. 열차 색은 점유자 색이고 인쇄 노선 색과 구분한다. 고전판의 30티켓/3장 배부와 개정판의 33티켓/4장 배부는 같지 않다. 이 검토는 선택 노선 복원 호환성에 한정한다. |

[TTR 현재 자산](../../public/game-art/real-boards/ticket-to-ride/board.json)의 선택 관계를 공식 2025 p2 지도와 대조했다. `21` Calgary–Winnipeg: white/6, `48` Winnipeg–Sault Ste. Marie: gray/6, `69` Toronto–Pittsburgh: gray/2, `78/79` New York–Washington: orange·black/각2, `80` Pittsburgh–Washington: gray/2, `83/84` Pittsburgh–Chicago: orange·black/각3. 따라서 이 사진을 다른 USA 사진으로 교체할 필요는 없다. 이 번호는 게임의 인쇄 식별자가 아닌 **현재 자산의 route ID**다.

공식 페이지의 [Old Rules All ZIP](https://cdn.svc.asmodee.net/production-daysofwonder/uploads/2025/07/old_rules_TTR_USA.zip) 안 `7201-T2R-Rules-EN-20240423_LOWRES.pdf`도 p2를 직접 열어 판본 차이를 확인했다. 개정판을 고전판 전체 규칙의 대체 근거로 쓰지 않았다.

## P7 — 우선 21종류의 identity 근거 지도

P6 12종류는 이미 명시돼 있다. 미선언 우선 후보는 Jaipur 2·Concordia 4·Hansa Teutonica 3의 **9종류**다. 아래는 구현안이며 현재 파일을 바꾸지 않았다. `[]`는 개별 실물의 이름/식별자 없음의 명시 선언이고, 색·수량·소유자·위치·액면을 대신 identity로 올리지 않는다. `UNRESOLVED`는 생략을 유지한다. `identityPropertyIds`는 복합 제목 조립 규칙이 아니다.

| 게임 / 종류 | 제안 또는 현행 identity | 공식 + 계약 근거 |
|---|---|---|
| Jaipur / cards | **제안 `[goodsType]`** | [공식 Space Cowboys PDF](https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/Rules-JAIPUR-12x17-Version-EN_BD.pdf) p2 Material은 그림 면을 여섯 상품과 낙타로 구분한다. [현재 계약](../../shared/readouts/contracts/jaipur.ts)의 해당 visible 필드가 정확히 상품·낙타 종류다. 카드 면 유형을 식별하며 개별 복사본 serial은 아니다. 현행 TTR `trainType`와 같은 면 유형 식별 방식이다. generic `printedName`은 쓰지 않는다. |
| Jaipur / tokens | **제안 `[]`** | 같은 p2의 상품·보너스·승리 표식은 혼합 종류다. `tokenType`는 종류, `printedValue`는 공개 면의 수치이고 이름·serial 필드가 없다. 숨은 보너스 액면은 추론하지 않는다. |
| Concordia / colonists | **제안 `[]`** | [공식 PD-Verlag 기본 PDF](https://www.pd-verlag.de/WebRoot/HostEurope/Shops/es719366/MediaGallery/Spielregeln/Concordia_rules_eng_1_1.pdf) p1 Material의 색별 육상/해상 실물. [현재 계약](../../shared/readouts/contracts/concordia.ts)은 외관색·종류와 수동 owner/location뿐이다. |
| Concordia / houses | **제안 `[]`** | 같은 p1: 집과 지역 보너스는 인쇄 이름 없는 실물/기호다. 현재 `pieceType`는 주택·지역 보너스 범주이며 명칭 필드가 없다. |
| Concordia / goods | **제안 `[]`** | 같은 p1: 다섯 상품과 화폐. `goodsType`는 재화·화폐 유형, `nominalValue`는 액면이다. 개별 명칭/식별자 필드는 없다. |
| Concordia / cards | **제안 `[printedName]`** | 같은 p1–3 Personality Cards에 Tribune·Architect·Prefect·Mercator·Diplomat·Senator 등 인쇄 표제가 있다. 현재 visible `printedName` 대응. `godSymbol`은 점수 관련 기호여서 제목 대체가 아니다. |
| Hansa Teutonica / tradesmen | **제안 `[]`** | [공식 Pegasus Big Box PDF](https://pegasus.de/en/NetiMedia/download?mediaId=018e5c283e69708e9b50c79cb8a8b317) p1: 색별 원반 merchant·큐브 trader. [현재 계약](../../shared/readouts/contracts/hansa-teutonica.ts)은 색·pieceType, 수동 owner/location. |
| Hansa Teutonica / board | **UNRESOLVED** | 같은 p1–2는 기본/동부/영국 지도와 Writing Desk를 나눈다. 현재 종류는 판의 `printedName`·`sideLabel`과 로컬 `slotLabel`을 함께 담는다. 전체 판 identity와 칸 표기를 구분할 discriminator가 없으므로 하나를 전 종류 제목으로 승격하지 않는다. |
| Hansa Teutonica / bonus | **UNRESOLVED** | 같은 p1은 여섯 보너스 효과의 기호를 구분한다. 현재 `bonusType` 설명은 ‘보너스 표식’뿐으로 기호별 효과 식별까지 뜻하는지 불충분하다. 단순 색/범주인지 효과 이름인지 계약 확인 전 강제 선언하지 않는다. |
| TTR / map | 현행 `[]` 유지 | 공식 2025 p2의 전체 지도와 로컬 도시/노선은 다른 단위다. `cityLabel`은 전체 지도 identity가 아니다. |
| TTR / trains | 현행 `[]` 유지 | 공식 2025 p2: 이름 없는 색별 열차. trainColor는 범주, owner는 수동이다. |
| TTR / cards | 현행 `[trainType]` 유지 | 공식 2025 p2–3: 여덟 색 카드·기관차의 면 유형. |
| TTR / tickets | 현행 `[]` 유지 | 공식 2025 p3–4: 두 도시+점수의 조합. 우선순위 배열로 복합 identity를 조립할 수 없다. |
| TTR / score | 현행 `[]` 유지 | 공식 2025 p2: 색별 점수 말. trackValue는 상태, owner는 수동이다. |
| Wingspan / birds | 현행 `[printedName]` 유지 | 공식 Rulepop `#bird-cards` 도해의 Name. habitat/cardArea는 수동 관계이며 identity가 아니다. |
| Wingspan / eggs | 현행 `[]` 유지 | 공식 Rulepop `#eggs`: 이름/serial 없는 알 실물. targetBird는 수동이다. |
| Wingspan / food | 현행 `[foodSymbol]` 유지 | 공식 Rulepop `#food`, `#birdfeeder`: 먹이 기호 식별. 토큰/주사위 itemType은 범주다. base의 다섯 먹이만 근거로 삼는다. |
| Wingspan / goals | 현행 `[]` 유지 | 공식 Rulepop `#bonus-cards`, `#scoring-goals`: 이름 있는 보너스 카드와 그림 목표 타일의 혼합. 전 종류에 단일 printedName을 강제할 수 없다. |
| Wingspan / actions | 현행 `[]` 유지 | 공식 Rulepop `#action-cubes`: 이름 없는 큐브. 색/owner/zone을 identity로 변환하지 않는다. |
| Kingdomino / dominoes | 현행 `[]` 유지, P4 별도 | 기본 PDF p2–3: 지형면의 두 지형·왕관은 범주·수치. 번호면 tileNumber의 조건부 identity는 면 계약 변경 이후 별도 결정이다. |
| Kingdomino / markers | 현행 `[]` 유지 | 기본 PDF p2: 이름 없는 성·왕 말. markerType는 종류, observedColor는 외관이다. |

확장 후보 9종류의 근거 상태는 **필드 지정2·명시 없음5·미해결2**다. 이를 392종류 전체 해결로 확대하지 않는다. 현재 authoring/generated의 P6 12행과 대조했으며 원자료·계약·선언 파일은 변경하지 않았다. 모든 제안은 unknown을 사진 정답으로 보충하는 규칙이 아니다.

## 보존 원문

원문·렌더는 `/Users/jeonggyuju/KeepBoard-private/goal-mode-20261118/photos/sources/`에만 있다. 공식 PDF p2와 2025 TTR p2, Concordia/Hansa p1, Jaipur p2의 페이지 렌더를 직접 확인했다. 모델/API/키 접근은 없다.

| 파일 | SHA256 |
|---|---|
| `kingdomino-base-en.pdf` | `8e88ea26dbf94a9fae943c9011f451dc936c04273f1b5559dcdd75b85f5c40b0` |
| `ttr-refresh-en.pdf` | `e8235f01f356049645a194ac2c1bf05ea0650ba665f3e3512eef960116051c53` |
| `ttr-classic-en.pdf` | `05b9ef696c91e2115cc9e92b4509e0535cbe63b6714c406e909a1de35dba1961` |
| `wingspan-rulepop.html` | `3a73b87dbb08360f5c15d812567bf8f742a595b6db9e95d41ccb8e40c15efccf` |
| `jaipur-base-en.pdf` | `f831fa5f2764abfdae25cb28af9f52b435d7cbc383753a602731c17efa6cef2c` |
| `concordia-base-en.pdf` | `0a0c875e81c00f09f82930a8fdf271ec41f852c110c5512db0d26a63f6c21f50` |
| `hansa-base-en.pdf` | `fd8c7eb9be68a80176d1aff36c56c5ecc3e8058f49fd2e158f13be11f164a318` |
