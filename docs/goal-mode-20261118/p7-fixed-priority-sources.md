# P7 고정 회귀 우선 종류 — 세 번째 증분

2026-11-18 · 기준 `3ff504960032f1454fb6d0c869969ba1035b66fc` · **VERIFIED**. 루미큐브 전용판을 제외한 지정 공통 계약 15종을 모두 대조했다. 채택은 **10종: 면 식별 3, explicit none 7**이며 **5종은 미선언 유지**다. 기존 authoring 31행은 변경하지 않는다. 사진·판독 결과·저장값은 근거로 쓰지 않았다.

`identityPropertyIds`는 우선순위 배열이며 복합 식별 조립 규칙이 아니다. 복합 식별을 현재 선언이 표현하지 못한다는 이유로 none을 선언하지 않는다. none은 공식 구성 도해와 현행 필드가 이름/개별 번호 없는 교환 가능한 부품임을 함께 확인한 경우에만 쓴다. 화폐의 액면과 점수 말의 현재 칸, 주사위 눈은 개별 식별 번호가 아니다. 원래 숫자·색·범주·수동 관계·알 수 없음·이미 알려진 인쇄 원문은 그대로 남는다.

| 게임 / 지정 종류 | 결정 | 공식 위치와 현재 계약의 연결 |
|---|---|---|
| 아줄 / tiles | none | A p2: 색당20개 반복 타일. 도해에 개별 이름/번호 없음. `tileColor`는 색·문양, `tileZone/rowIndex`는 수동. 같은 색 실물은 교환 가능 |
| 아줄 / boards | **미선언** | A p2: 개인판과 공장 디스플레이가 서로 다른 단위. 현행 종류는 `printedName/boardSide/factoryLabel/scoreTrack`를 함께 담음. 전체 판·공장·로컬 점수칸 식별을 구분할 정확한 subtype 없음 |
| 아줄 / first | **미선언** | A p2 도해 F에1이 표시된 유일 시작 말. `tokenLabel`이 역할 표기를 넘는 면 식별자인지, none인지 확정하지 않음. 교환 가능한 무명 반복 부품이라는 근거도 불충분 |
| 아줄 / score | none | A p2 도해 B의 무명 점수 큐브. `trackValue`는 현재 점수칸, `owner`는 수동. 개별 번호가 아님 |
| 코드네임 / key | **미선언** | B Description: 키의 팀·행인·암살 배치. `visiblePattern`은 허용된 역할 화면의 자유 텍스트 표기. 전체25칸 패턴과 회전을 정확히 표현하는 식별 계약이 없으며, 무명이라는 이유로 none 처리하지 않음 |
| 코드네임 / covers | `[coverType]` | B Components: 두 팀 요원·이중요원·행인·암살. visible `coverType`은 이미 공개된 팀/일반/암살 면 표식. 기존 동일 필드를 category에서 identity로 옮겨 중복을 피함. 숨은 역할·`wordTarget` 추론 없음 |
| 하나비 / cards | **미선언** | C 인쇄p1: 각 색에1–5가 반복되는 색+숫자 복합 면 식별. `suit`나 `number` 하나만으로 면을 식별하지 못함. 두 속성을 우선순위 배열에 넣으면 복합이 되지 않음 |
| 하나비 / tokens | none, category=`tokenType` 유지 | C 인쇄p1 구성 도해: 반복 단서·실수 표식. 이름/개별 번호 없음. `tokenSide`는 상태, 같은 종류/면은 교환 가능 |
| 마치코로 / coins | none | D p3: 반복1/5/10 화폐. `nominalValue`는 액면이며 개별 번호 아님. 같은 액면은 교환 가능 |
| 마치코로 / dice | none | D p3: 개별 이름/번호 없는 보통 주사위2개. `dieValue`는 현재 눈, `used`는 수동 상태 |
| 사그라다 / dice | none | E p1: 다섯 색 각18개. `dieColor`와 `dieValue`는 색과 현재 명도/눈. 같은 색 주사위는 교환 가능하며 개별 이름/번호 없음 |
| 사그라다 / windows | **미선언** | E p1–2: 이름 있는 양면 패턴 카드와 이름 없는 창틀을 현행 종류 하나로 묶음. `patternLabel`은 패턴 표기지만 창틀 전체·로컬 `cellConstraint`의 식별자가 아님. 정확한 subtype 분리가 없어 강제하지 않음 |
| 사그라다 / cards | `[printedName]`, category=`cardType` 유지 | E p1–2: 도구·공개목표·개인목표 각 인쇄 제목(Eglomise Brush, Light Shades, Shades of Green)이 도해에 있음. 현행 visible 제목에 직접 대응. 숨은 개인목표는 추론하지 않음 |
| 사그라다 / tokens | none, category=`tokenType` 유지 | E p1: 무명 은총 토큰과 점수 표식. 현행 필드는 색·은총 종류와 수동 위치/도구 관계이며 개별 식별자 없음. 표식의50은 점수 누적 표기, serial이 아님 |
| 젝스님트 / cards | `[number]` | F PDF p1:104장의1–104 번호가 각 카드 면을 구분. `penaltyIcons`는 별도 벌점 사실이며 식별자로 사용하지 않음. 번호로 벌점·점수·줄·누락값을 계산하지 않음 |

## 공식 원문 핀

원본·텍스트·페이지 렌더는 Git 밖 `/Users/jeonggyuju/KeepBoard-private/goal-mode-20261118/p7-fixed-priority-evidence/sources/`에 있다. 원문 도해를 직접 확인했다. 아래는 기본판 구성 의미만을 지원하며 새 literal/domain·점수 규칙·소유/비공개 수집 정책의 근거가 아니다.

| 참조 | 공식 원문 / 판본·위치 | SHA-256 |
|---|---|---|
| A | [Next Move Azul](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf), 기본판 PDF/인쇄p2 Game Setup·A–F 도해 | `31ba3d087e8d9ff26dfe3c0fd36813b5f8832f7c8ebe7f56d145b4b4f2103e33` |
| B | [CGE Codenames 현재 기본판 공식 페이지](https://www.czechgames.com/games/codenames), 2025 Description·Components HTML. 구 PDF 주소는 현재 페이지로 redirect되어 사용하지 않음 | `b8c73f067562b665e86bd08351cf453ce44a6be55924895737bf42c3954e7ab4` |
| C | [ABACUSSPIELE Hanabi](https://abacusspiele.de/wp-content/uploads/2021/01/Hanabi_Regel.pdf), 카드 기본판 PDF page1 오른쪽 패널의 인쇄p1 Spielmaterial. 무지개 변형/대체 토큰 제외 | `843da5afdf2139c0a2cb5e9b799a9a10ce6e55f7e5b388e661ec70698c2237fb` |
| D | [Pandasaurus가 연결한 Machi Koro PDF](https://www.dropbox.com/scl/fi/v2hw5o0zu9wefj8bjfhrb/Machi-Koro-Rulebook.pdf?rlkey=h10b4dxeeeo43wugb7cfvt493&dl=1), [공식 연결 페이지](https://pandasaurusgames.com/products/machi-koro), 5th Anniversary 기본판 p3 Components.2/Legacy/Life 제외 | `db8e242809a8c5a99facdc2940fde4a7487479f1c307314ec56f8b04302ac358` |
| E | [Floodgate Sagrada](https://media.floodgate.games/rule-books/Sagrada-Rule-Book.pdf), 기본판 v1.2 PDF p1 Components·p2 Player/Game Setup | `b52aa7fbaaa318b1e43b46e91aaed0c7e0b792e530cef046ce8b14c788cadb21` |
| F | [AMIGO6nimmt04910 기본 규칙](https://blog.amigo-spiele.de/content/ap/rule/04910-DE-AmigoRule.pdf), PDF page1 Inhalt·면 도해. 기념판 특수카드/보드게임 제외 | `90c631d536c195494e0c1ecea80636218c3bad5fb272bd497deaf2e1fcc59b41` |

채택10행에는 URL·SHA·정확한 위치·판본 제한을 provenance로 넣었다. 미선언5종은 전 파일의 omission을 유지했다. 기존31행·생성기·계약·도메인·원자료 pin·상태·요청·점수 코드는 변경하지 않는다. 전역 결과는 identity30 / none26 / undeclared365, category257이다. 이 숫자는 선언 수이며 판독 정확도·출시 준비 인증이 아니다.

검증 범위는 생성 재현성과 좁은 선언/보존 시험이다. 전체 test/build와 화면 비교는 감독 소유이며 이 증분에서는 실행하지 않았다.
