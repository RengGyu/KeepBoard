# 규칙 우선 독립 메모

2026-11-15. 원사진을 열기 **전** 공식 출판사 규칙을 확인하여 고정한 필요 구조. 제품 출력·기존 판정은 정답 근거로 사용하지 않았다. 이 문서는 연구 제안이며 제품 구현/사용자 채택을 뜻하지 않는다.

| 게임 | 사진 보기 전 확인한 필요 구조 | 공식 근거 |
|---|---|---|
| Rummikub | 공용 meld의 경계와 run/group 구별, run 내부 순서, 개인 rack와 face-down pool 분리. 공용 묶음은 낸 사람의 소유 영역이 아니다. 조커의 대체 색은 유일하지 않을 수 있다. 현재 차례/최초 등록 여부는 사진만으로 알 수 없다. | [Lemada 2600 English](https://rummikub.com/wp-content/uploads/2019/12/2600-English.pdf), PDF pp.1–3, 일반/XP 구성 분리 |
| Hanabi | 색별 공용 fireworks(1→5), 공개 discard, 숨은 draw, 타인에게만 앞면을 보이는 개인 hand, 정보/실수 토큰. 손패 위치와 받은 힌트의 연결이 재개 지식에 중요하다. 사진에 보인다고 모두에게 공개할 수는 없다. | [ABACUSSPIELE 독일어 기본+변형](https://abacusspiele.de/wp-content/uploads/2021/01/Hanabi_Regel.pdf), 인쇄 pp.1–6(2개 접지 PDF면) |
| Azul | 공장별 선택 집합/공용 중앙, 개인 pattern line(용량1–5), wall(5×5), floor, 점수, 시작 토큰, bag/lid. 인쇄 무늬와 실제 타일을 구별. 벽붙이기 진행 중이면 처리 지점이 필요하다. | [Next Move English ©2018](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf), pp.2–6 |
| Carcassonne | 성장하는 공용 타일 격자, 각 타일 회전과 경계 지형 연결, meeple의 타일 **내 지형** 소속, 색별 공급/점수. 타일은 개인 소유가 아니다. 연결된 지형에 여러 meeple이 남는 상황은 합법적으로 생긴다. | [Z-Man 3rd-edition main](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carcassonne_v3_rulesheet_en-1.pdf), pp.2–6; [supplement](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carcassonne_v3_supplement_en.pdf), farmers p.1 |
| Dominion | 공용 Supply의 카드명별 pile/빈 pile, 공용 Trash, 개인 deck/hand/discard/in-play. draw 순서는 보존하되 불명 앞면은 공개하지 않는다. discard는 공개 top와 비공개 내부를 구별; 내부 순서가 게임상 필수는 아니다. 턴 중 actions/buys/coins/미해결 효과가 필요하다. | [Rio Grande 2nd-edition, 2021 printing](https://www.riograndegames.com/wp-content/uploads/2016/09/Dominion2nd.pdf), pp.3–9. 기존 명세의 [old rulebook](https://www.riograndegames.com/wp-content/uploads/2020/03/Dominion-gameRules.pdf)은 다른 카드 로스터 |
| Sagrada | 개인 4×5 window의 빈칸/색/윗면 눈, pattern/방향, 공용 draft pool/round-track의 회차별 잔여 dice, tools와 그 위 favor, 공용 objectives/비공개 objective, 개인 favor. 왕복 draft에서 현 회차/진행방향/기처리 차례가 중요하다. | [Floodgate SA01 Second Printing](https://floodgategames.com/Sagrada/Sagrada-Rules-Floodgate-Games-SA01.pdf), pp.1–4 |
| Lost Cities | 중앙 색별 discard top, 양편 독립 색별 expedition(투자 먼저/숫자 증가), 공용 숨은 draw, 개인 숨은 hand. expedition 겹침은 모든 카드 값 보존, discard 겹침은 top/내부 층 보존. 한 색 한 줄로 양편/중앙을 합치면 안 된다. | [Thames & Kosmos 691821, ©2018](https://www.thamesandkosmos.co.uk/wp-content/uploads/2020/04/691821_LC_Card_Game.pdf), pp.2–3. 기본5색/6색 변형 구별 |
| 7 Wonders | 개인 Wonder 판본/side와 stage별 뒷면 카드, 개인 공개 built city/coins/military, 숨은 draft hands/선택 카드, 공용 discard/미사용 Age decks/토큰 공급. 좌우 이웃 고리와 Age별 pass 방향은 의미 관계다. 같은 색 카드 겹침은 효과를 보이기 위한 것이며 건설 시간순과 같지 않다. | [Repos 2020 English](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders/en/sev-en02-rules-1716388903zBEZx.pdf), pp.2–8 |

공통 제안: `observation`(물체/가림/사진 위치), `hypothesis`(역할/소속/부분순서), `confirmed relation`(근거 있는 역할/칸/부착), `resume checkpoint`(차례/phase/비공개 실물 보존)를 분리한다. 규칙은 후보와 충돌 조건을 제시하며, 관측 누락을 자동으로 채우는 근거가 아니다.
