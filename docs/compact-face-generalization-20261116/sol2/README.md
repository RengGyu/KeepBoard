# 공통 압축 면 — 동일 합성 입력 전후 감사

VERIFIED: 기준 `e914be9dbf158a12bc2b3498796fdcd41cbeccea`에서 입력·집계 정의를 먼저 고정한 뒤 **117계약 / 421구성물 × 4 = 1,684사례**를 전수 실행했다. 실제 `pieceFaceValues`, `compactFaceContent`, `GenericPieceArt`의 compact SSR을 호출했다. 제품 변경·사진/저장응답 열람·provider/유료/Git 변경 0.

## 분모·정의

권위 `catalogPacks`와 사진 index/manifest는 각각120, exact `readoutDefinition`/`GAME_READOUTS` 공통 계약은117이다. 나머지 `catan-base`, `rummikub`, `splendor`는 각 nativeBridge가 있는 전용 경로로 제외 사유를 별도 기록했다. 카드/비카드는 실제 runtime component.kind 기준 **112/309**, 누락 runtime descriptor0이다.

각 구성물에 값 전체 채움/이름만 미상/전체 미상/뒷면 4사례를 동일 규칙으로 만들었다. enum 첫 값, 정수3, text 속성 label, boolean true 및 나머지 형식의 타입 표본이다. 전체 typed readout 검증 통과, 실제 계약에서 숫자 도메인 대체0이다. 이름 개념 없는206개와 back 없는252개에도 사례 행은 보존하되 not-applicable로 구분한다. 같은 piece.id를 재사용한 **서로 독립인 4시나리오**이며 실제 동시 population이 아니다. 색·이름 다양성을 추가로 만들지 않았다.

‘빈 본문’은 알려진 non-absent face 속성이 있는데 실제 face-content 문자열이 빈 경우, ‘이름만 미확인’은 알려진 값이 있는데 문자열이 정확히 ‘이름 미확인’인 경우다. 본문이 없다는 것은 SVG·색·배경까지 픽셀상 비었다는 뜻이 아니다.

| 시나리오 | 적용 가능 구성물 | known인데 빈 본문 | 알려진 값 있어도 이름 미확인만 | known 표시값 없음 |
|---|---:|---:|---:|---:|
| 전체 채움 | 421 | 195 (모두 비카드, 96게임) | 0 | 196 |
| 이름만 미상 | 215 | 0 | 77 (72게임) | 152 |
| 전체 미상 | 421 | 0 | 0 | 0 (known 자체 없음) |
| 뒷면 | 169 | 0 | 1 | 14 |

뒷면 표현 가능169개 모두 explicit back 표시 대신 미확인 언어로 남았다. 전체 채움에서 카드는112개 모두 이름 등 표시값이 있으나, 이름이 미상이면 Dominion/cards처럼 알려진 cardType이 있어도 이름 미확인만 남는 경우가 있다. 전체 채움의 비카드195개는 Odin/goods·workers·boards, Age of Innovation/map·identity·tiles 등 선언 text/enum만 있고 수치가 없는 종류가 포함된다. 전수 game/component/원 property·실제 표시·HTML은 private 결과에 있다.

전체 채움의 숨겨진 text를 property ID별로 합치면 observedColor206, printedName103, cardType51, sideLabel47, itemType27, tokenType19, pieceType18, resourceType17, markerType15, tileType9개다(한 구성물당 해당 속성1회). cardType·역할·지형 같은 선언 text/enum도 선택되지 않을 수 있다. 숨김 자체를 모두 결함으로 판정하지 않았다. prescribed text=label은 실제 색 이름이 아니므로 color-only0을 ‘색 정보 손실 없음’으로 해석하면 안 된다. 이 감사는 같은 종류의 실제 여러 실물 간 균일성·식별 성능을 증명하지 않는다.

## 재현·불변 산출물

명령: `npx tsx --test tests/compact-face-audit.test.ts` **5/5 PASS**. 이어 `npx tsx tools/compact-face-audit.ts prepare PRIVATE_DIR`, `... run PRIVATE_DIR before` 각 exit0. 실행 전후33개 source input SHA 동일, 원 readout/source pin 보존. plan/결과/HTML은 `wx` 생성으로 덮어쓸 수 없다. 코드·입력 정의와 기준 커밋 source33개를 before-source에 별도 보존했다. 후속 selector 변경 뒤 after는 actual wrapper/context 연결과 감독의 export 동결 지시 후 별도 label로 수행하며 before를 재작성하지 않는다.

`PRIVATE_DIR=/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/sol2`

| 산출물 | SHA256 |
|---|---|
| tools/compact-face-audit.ts | acdd77b93f607e3494903bf18740b382ea47e4e2384d530ac7442b9d461dc48b |
| tests/compact-face-audit.test.ts | e3b64b0e99840e20625926df61f7dab78619ec052269666448ef2738292ce333 |
| plan.json | 2f66c6fbca0314f71ed3dc5d3a3c00aae8f0293b1c7cf3fef70ea3ee62b62713 |
| before.json | 04c58023b4a5ebc1154129f15cb17ce91885c878b6d9914cab6dde50edb799cd |
| before.html | d44b84ee02f25efd25d487cf8ba20ed0b22b3e09f9542eeaef053e08786ffca7 |

`before-findings.json`은 불변 before 결과에서 별도로 파생한 **전체4시나리오별** 집계·영향 game/component 목록이며, 원 plan/JSON/HTML은 변경0이다. `tests-before.log`, `prepare.log`, `before.log`도 같은 private 폴더에 있다.

한계: prescribed 합성값·SSR 기준으로 실제 사진 판독 정확도, DOM 픽셀 잘림, 휴대폰, native 실물58 표시, 실제 population 균일성, 게임 전체 복원 품질은 평가하지 않았다. 원문/값/수동/receipt/프로필을 수정하거나 selector를 사례에 맞춰 구현하지 않았다.


## 동결된 UI 후 동일 입력 after

VERIFIED: 감독이 제품 export를 동결한 뒤 **같은 case SHA `8715632a6289d9511a0a91d6a59a0558f58fcc47051dce39ee77b63b4e7bdfd2`의 1,684사례**를 after label로 한 번 실행했다. 각 사례를 독립 singleton으로 `compactFaceContexts`에 전달하고, 실제 `compactFaceForPiece`와 `GenericPieceArt`에 동일 context·effectiveValues를 전달했다. 네 사례를 하나의 population으로 섞거나 값·기준을 바꾸지 않았다. 감사 tool/test의 adapter만 갱신했으며 제품 파일 쓰기는0이다.

| 시나리오 | 적용 분모 | known 빈 본문 전→후 | known 있어도 이름 미확인만 전→후 | known 표시값 없음 전→후 |
|---|---:|---:|---:|---:|
| 전체 채움 | 421 (카드112/비카드309) | 195→25 | 0→0 | 196→25 |
| 이름만 미상 | 215 (카드112/비카드103) | 0→0 | 77→7 | 152→9 |
| 전체 미상 | 421 | 0→0 | 0→0 | 0→0 |
| 뒷면 | 169 (카드112/비카드57) | 0→0 | 1→0 | 14→14 |

전체 채움 빈 본문 영향은96→22게임이다. 모두 비카드이며 남은25구성물에는 Akropolis/chief-architect, Barrage/water, Dominion/zones, Everdell/workers, Wingspan/eggs 등이 있다. 색 설명만 있거나 종류와 같은 설명을 보수적으로 생략하는 항목을 포함하며, 남은25개 전체를 식별 실패로 판정하지 않는다. 이름 미상 시 이름 미확인만 남는 영향은72→7게임: Arcs/cards, Eldritch Horror/cards, Marvel Champions/cards, Res Arcana/cards, Robinson Crusoe/cards, Stone Age/cards, Ticket to Ride/cards다. 남은 알려진 값은 복합 marks 또는 종류·색 설명 등이며 임의 이름을 만들지 않았다. Dominion/cards, Cockroach Poker/cards, Agricola/cards 등은 알려진 대체 표시가 생겼다.

뒷면의 미확인 언어는169→0이며 **169/169가 명시 ‘뒷면’**을 표시했다. 뒷면의 known 표시값 없음14는 숨겨야 할 속성을 뒷면 표시로 대체한 동일 기준 계수이므로 회귀로 판단하지 않는다. 전체 미상0은 known 자체가 없다는 뜻이다. 색-only 계수는 전후0이며 prescribed label이 실제 색이 아니라는 기존 한계를 그대로 유지한다.

전체 채움 숨겨진 text(property ID별 구성물 수)의 주요 전→후는 observedColor206→206, printedName103→0, cardType51→51, sideLabel47→47, itemType27→8, pieceType18→5, tileType9→9다. filled에서는 실제 이름이 대체 설명보다 우선하므로 cardType·sideLabel이 숨겨지는 경우가 남는다. 이는 이름 미상 시나리오의 대체 표시 회복과 구분한다. 네 시나리오별 숨긴 text 전체 및 각 metric의 **전체 game/component 목록**은 `before-after-findings.json`에 보존했다.

재현 명령 `npx tsx --test tests/compact-face-audit.test.ts` **5/5 PASS**, `npx tsx tools/compact-face-audit.ts run PRIVATE_DIR after` exit0. 첫 sandbox 시도는 tsx IPC EPERM으로 테스트 시작 전 종료됐고 허용된 실행으로5/5를 확인했다. before의 plan/JSON/HTML/파생 findings와 source33+기준 tool/test2개 사본은 불변이다. 1,684개 id/inputSHA exact동일, non-display source pins동일, after 실행 전후33개 source pins동일 및 종료 후 재대조 PASS다. `tests-after.log`, `after.log`는 새 파일이며 before 로그를 덮지 않았다.

| 새 산출물 / adapter | SHA256 |
|---|---|
| tools/compact-face-audit.ts (after adapter) | 843fd104552406e3da34237ba75ec1517832db70cfcb994ad1390fe94ff39464 |
| tests/compact-face-audit.test.ts (after adapter) | 203718b7ade2c910f7d2f3f4d1ea8b747c4c8b7c04c6f6308c0578726b43a70e |
| after.json | c5ad6932f0268c8798dbf573e8cfd82913e0a247067720ece68b7651dc4a9065 |
| after.html | e3903efa1730b9aaf35fd3ebc31c529e33516ae6aac4af3bc5fdfe0a91dbb3f8 |
| before-after-findings.json | b2f483caf3cea9d2443fb7bab186ec3ccb7cd1235c9a4d52335c6cf6adda7359 |
| src/pieceFaceValues.ts (read-only wrapper pin) | cd4dffd5bd2919b54b23759197bc81523461e25f32ceafcad418fd02fc56baf0 |
| src/GenericPieceArt.tsx (read-only renderer pin) | e8e2d391abc084281ca0b183edf0afe08cd8b327fb38354a2c3de23b221d3ce1 |

독립 singleton 감사는 실제 여러 실물의 동일값 suppression·다양성 증명을 시험하지 않는다. 그 정책의 multi-item 검사는 Sol1 소유이며 본 감사 수치와 합산하지 않았다. 사진·native·실폰·픽셀 잘림·판독 정확도 평가는 여전히 범위 밖이다. 새 provider/제품 수정/전체suite·build/커밋0, 감사 adapter·산출물을 동결해 소유권을 반환한다.
