# 8종 게임의 재개 가능한 의미 구조

2026-11-15 · 게임 연구자 · **연구 제안 / 제품 구현 아님**

**결론:** 사진 줄의 모양을 다시 그리는 것으로는 재개 상태가 보존되지 않는다. `영역 역할 → 실제 인스턴스 → 회원/칸/연결/층 → 필요한 진행 상태`를 함께 보존해야 한다. 모든 관계를 알아야 그림을 보여줄 수 있다는 뜻은 아니다. 미확정 관계는 후보로 두고 관측값·원사진은 즉시 재사용할 수 있다.

작업 범위는 [작업 카드](../expert-task.md). 설정은 감독이 actual/effective/runtime `gpt-6.1-sol/high`, Normal 확인 완료로 전달했다(**REPORTED**). 작업자는 runtime 규칙을 읽고, 공식 규칙 필요조건을 [rules-first.md](rules-first.md)에 먼저 기록한 뒤 원사진 8장을 `view_image`로 직접 열었다(**VERIFIED**). 기존 AI 응답/제품 화면/기존 GT는 게임 정답 근거로 읽지 않았다. 아래 자산 검토는 독립 필요조건을 고정한 **후** 수행했다.

## 근거의 경계

- **VERIFIED · 규칙:** 출판사/원저자 문서에서 확인한 게임 구조. 실제 사진에서 해당 상황이 발생했다는 증거는 아니다.
- **VERIFIED · 사진:** 원사진에서 직접 보인 물체/배치. 아래 설명은 부분 구조 관찰이며 전수 실물 정답·정확도 평가는 아니다.
- **RECOMMENDATION · 설계 추론:** 규칙과 사진을 연결한 저장 계약·표시·수용 사례. 현재 구현 기능이라고 주장하지 않는다.
- **UNCLEAR:** 가려진 정보/판본/사람 매핑/phase 등 증거가 부족한 부분. `없음`, `0`, 확정 owner로 치환하지 않는다.

출처의 정확 URL·판본·페이지·접근 상태는 [evidence.json](evidence.json)에 있다. 페이지는 인쇄 페이지가 우선이며 하나비는 2개 PDF면에 인쇄 pp.1–6이 배치된 접지 문서다. 웹에서 본 규칙의 원문을 대량 복제하지 않았다.

## 공통 의미 계약

[game-semantics.json](game-semantics.json)은 **명세 제안**이며 현재 런타임 schema와의 호환을 뜻하지 않는다. 새 renderer나 규칙 엔진을 전제하지 않고, 기존 영역/관계/저장 기능의 확장·검토 기준으로 쓴다.

| 층 | 보존할 것 | 승격하면 안 되는 것 |
|---|---|---|
| 원관측 | source/transform, 실제 object ID, 읽힌 값, 면, 가림, bbox, 관측된 겹침 | 같은 색/가까운 중심만으로 owner·역할·정식 칸 |
| 의미 후보 | 역할 후보, 익명 board/seat 인스턴스 후보, 회원/층/부분순서 후보와 근거 | `요청한 영역`을 해당 물체가 실제 속한 영역으로 간주 |
| 확인 관계 | `memberOf`, `occupiesCell`, `attachedToFeature`, `above`, `precedes`, `neighborOf`, scope | 규칙상 가능한 관계를 관측 완료로 저장 |
| 재개 지점 | 필요할 때 차례/phase/미처리 효과와 불명 상태, 실물 보존 방법 | 사진 한 장으로 모든 숨은 상태를 알았다는 완료 표시 |

관계마다 `status: observed / inferred / confirmed / unresolved / conflicting`와 `basis: photo / rule / user / preserved-physical`을 둔다. 규칙만 근거인 관계는 `observed`가 될 수 없다. 물체가 보이는 사실과 역할이 확인된 사실은 서로 다른 assertion으로 둘 수 있다. 후보의 근거 강도 숫자만으로 확정 승격하지 않는다.

`area role`(예: discard), `instance`(어느 discard), `owner`(누구의 것), `slot`(어느 정식 칸), `display group`(읽기 좋게 모은 것)을 분리한다. 익명 개인판 인스턴스는 가능하지만 실제 사람과 연결하지 않는다. 공용 시장의 여러 pile도 하나의 ‘공용 영역’ 안에서 각각 구별해야 한다.

불명 상태는 `not_observed / occluded / not_requested / not_applicable / conflicting`을 구분한다. 명시적으로 확인된 빈칸/빈더미만 `empty`다. 사진 밖을 빈 상태로 만들지 않는다. 규칙상 총구성품 수는 누락 검토의 단서이며 보이지 않은 물체 생성 근거가 아니다.

재개를 위한 숨은 정보 보존은 **실물 묶음·방향·덱 순서 유지**로도 충족할 수 있다. 불명 앞면을 촬영하거나 공개해야만 저장할 수 있게 만들지 않는다. 턴 중 정리라면 지금 처리 중인 행동만 묻고, 다음 차례가 명확한 턴 경계에서는 불필요한 세부 행동 로그를 요구하지 않는다.

## Rummikub

**VERIFIED · 규칙:** 공용 meld는 같은 숫자/다른 색의 group 또는 같은 색/연속 숫자의 run이다. 기존 meld는 재배열 가능하며, 개인 rack와 face-down pool은 별개다. 조커가 들어간 3개 group에서는 대체 색이 복수일 수 있다. 턴 중 조작이 미완료라면 이전 상태로 되돌리는 절차가 있어 턴 종료 상태와 구별해야 한다. [Lemada 공식 2600 규칙](https://rummikub.com/wp-content/uploads/2019/12/2600-English.pdf), pp.1–4, Classic 부분.

**VERIFIED · 사진:** 서로 떨어진 타일 무리가 있고, 같은 숫자 여러 색 무리와 한 색의 이어지는 숫자 무리가 보인다. 테이블 타일은 서로 다른 방향을 향한다. 주변 rack의 일부는 뒤쪽/화면 경계라 앞면 전체가 보이지 않는다. **UNCLEAR:** 전체 pool, 사람별 rack 내용, 현 차례/최초 등록 여부, 촬영이 턴 완료 직후인지.

**RECOMMENDATION:** 공용 meld 경계·회원과 run 순서를 가로 묶음으로 보존한다. group 내부 색 순서는 표시 순서로 둘 수 있지만 낸 사람 소유를 만들지 않는다. rack은 공개 테이블과 분리한 실물 보존/제한 열람 영역이다. 겹친 타일을 제거하거나 합법 조합이 되게 숫자를 보정하지 않는다. 조커는 인쇄값과 현재 역할 후보를 분리한다.

**수용 사례:** 테이블을 회전한 사진에서도 동일 meld 회원·run 연결이 유지되어야 한다. 두 meld를 가깝게 옮겼다고 합쳐지면 실패다. group의 빈 색 후보가 여럿이면 조커를 특정 색으로 확정하지 않아야 한다. 숫자 목록만 같아도 meld 경계를 잃으면 재개 복원 미충족이다.

## Hanabi

**VERIFIED · 규칙:** 공용 불꽃은 색별 1→5, 버림은 공개, draw는 뒷면이다. 손패 앞면은 소지자 본인에게 숨겨지고 동료에게 보인다. 손패 재정렬은 허용되지만 힌트가 가리킨 카드와 연결돼야 한다. 단서/실수 상태와 덱 소진 후 마지막 차례도 필요하다. [ABACUSSPIELE 공식 규칙](https://abacusspiele.de/wp-content/uploads/2021/01/Hanabi_Regel.pdf), 인쇄 pp.1–6. 이 판의 ‘해당 색/숫자 0개’ 힌트 허용을 다른 판에 자동 적용하지 않는다.

**VERIFIED · 사진:** 가운데 색별로 겹친 세로 카드 열, 오른쪽 흩어진 앞면 카드, 위/아래 rail에 놓인 카드, 왼쪽 토큰이 보인다. 가운데 열은 불꽃 후보, 오른쪽은 버림 후보라는 **추론**이다. **UNCLEAR:** rail과 사람 연결, 힌트 이력, 토큰의 정확한 사용면/겹친 수량, 화면 밖 draw/다른 손패. 사진을 보는 시점은 게임 플레이어별 허용 시점과 같지 않다.

**RECOMMENDATION:** 불꽃의 색·진행 최고값과 관측 회원, 버림 회원, draw 실물 순서, 손패의 카드별 안정 ID/위치/힌트 연결을 따로 보존한다. 손패를 무조건 원위치 고정하는 규칙은 만들지 않는다. 힌트 전달 대상이 바뀌지 않도록 재정렬 후에도 참조를 유지한다. `owner_private`만으로 본인에게 앞면을 보여주면 안 되고 `everyone_except_holder`가 필요하다.

**수용 사례:** 같은 색 카드라도 버림 카드가 불꽃으로 합쳐지면 실패다. rail 순서를 바꿔도 힌트가 같은 실물에 연결돼야 한다. 본인용 재개 화면은 촬영 때 보였던 자기 카드 앞면을 노출하지 않아야 한다. 불꽃에 보이지 않는 하위 카드를 규칙으로 새 관측 생성하면 실패다.

## Azul

**VERIFIED · 규칙:** 각 공장과 중앙은 다른 선택 집합이다. 개인판에는 용량1–5인 pattern lines, 5×5 wall, 순서 있는 floor/점수가 있다. bag와 사용 후 lid는 분리된다. 공장 배치 위치는 고정 주소가 아니다. 색 벽/회색 변형을 구별하고, 벽붙이기는 위에서 아래로 처리한다. [Next Move 공식 규칙](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf), pp.2–6.

**VERIFIED · 사진:** 한 개인 벽과 왼쪽 pattern 일부를 근접 촬영했다. 입체 타일의 높이·그림자와 인쇄된 빈 벽 무늬가 구별된다. 공장 원판 일부는 화면 가장자리에 있다. **UNCLEAR:** 전체 공장/중앙, 다른 개인판, floor 전체, 정확한 점수 위치, bag/lid, 현재 phase. 사진 밖 pattern 부분은 비어 있다고 판정할 수 없다.

**RECOMMENDATION:** `factory instance → tiles`와 `center → tiles`, `board instance → pattern row / wall cell / floor position`을 분리한다. 같은 색 타일이라도 벽/대기줄/중앙은 역할이 다르다. 정식 벽 칸은 판의 방향과 경계를 확인한 뒤 부여하고, 인쇄 무늬는 occupied 타일이 아니다. 벽붙이기 중이면 이미 옮겨 점수 낸 줄의 진행점만 보완한다. 닫힌 bag는 내용 추측 없이 실물 보존한다.

**수용 사례:** 같은 색 타일의 총수만 같아도 공장 간 회원이 바뀌면 실패다. 인쇄 무늬만 있는 벽 칸은 빈칸으로 남겨야 한다. 잘린 개인판에서는 보이는 부분의 주소만 확인하며 전체25칸을 관측 완료로 채우지 않아야 한다.

## Carcassonne

**VERIFIED · 규칙:** draw→타일 연결→선택적 meeple→득점 순서다. 공용 지도는 타일 회전과 지형 경계 연결로 구성된다. meeple은 타일 내 도로/도시/수도원/들판에 놓이며 연결된 지형에 여러 색 meeple이 합법적으로 모일 수 있다. 농부는 누워 놓고 회수 시점이 다르다. [Z-Man 공식 본규칙](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carcassonne_v3_rulesheet_en-1.pdf), pp.2–6; [공식 보충규칙](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carcassonne_v3_supplement_en.pdf), p.1.

**VERIFIED · 사진:** 중앙 타일들이 변을 맞대고 비직사각형 지도를 만든다. 여러 색 말이 지도와 별도 점수판/공급 무리에 있고, 손에 든 타일도 보인다. 지도에 빈 공간과 타일 경계가 보인다. **UNCLEAR:** 작은/가린 지형 세부와 말의 정확한 segment, 전체 잔여 tile 수, 손의 타일이 현재 행동인지, 사람/색 매핑, 점수판을 한 바퀴 넘었는지. 과거 아트와 현행 v3 세부 타일 일치는 인증하지 않았다.

**RECOMMENDATION:** 무한히 확장 가능한 상대 격자+회전, 타일 내부 feature segment와 변 사이 연결을 보존한다. meeple은 `tileId + featureId`에 붙이고 타일 중심 소속만으로 끝내지 않는다. 누운 자세는 농부 후보 근거이며 가림/다른 모양이면 유보한다. 색은 사람 이름이 아니다. 완성/득점 전후와 공급·점수말은 분리한다.

**수용 사례:** 지도를 통째 회전/평행이동해도 연결 그래프가 같아야 한다. 같은 타일의 서로 끊긴 도시 두 조각은 다른 feature다. 길 위와 들판 위 말을 같은 위치로 복원하면 실패다. 합법적인 다색 점유를 오류로 삭제하면 실패다.

## Dominion

**VERIFIED · 규칙:** 공용 Supply의 이름별 pile/빈 pile과 Trash, 개인 draw/hand/discard/in-play를 구별한다. actions→buys→cleanup 및 미해결 효과가 진행을 결정한다. draw 순서는 중요하다. 버림 내부는 열람/계수할 수 없고 공개 top만 구별하며 내부 순서 자체는 유지 의무가 없다. Trash는 공개 열람 가능하다. [Rio Grande 공식 2판, 2021 printing](https://www.riograndegames.com/wp-content/uploads/2016/09/Dominion2nd.pdf), pp.3–9. 기존 명세의 구판 PDF와 카드 로스터를 혼합하지 않는다.

**VERIFIED · 사진:** 중앙에 여러 앞면 더미와 일부 노출된 겹침, 주변에 뒷면 개인 더미·손에 든 카드가 보인다. 같은 종류 기본 카드가 중앙에 반복되는 모습은 Supply 역할의 강한 후보다. **UNCLEAR:** 작은 카드명 전체, pile 깊이, 비어 있는 pile의 자리, 주변 더미의 draw/discard/play 판별과 owner, 현 phase/남은 action·buy·coin, 사진의 정확한 판본/확장.

**RECOMMENDATION:** 카드명+역할로 pile identity를 보존한다. 같은 카드명이라도 공급과 개인 버림은 합치지 않는다. 표면 한 장을 더미 수량1로 확정하지 않는다. draw는 봉인/방향으로 순서를 보존하고 앞면을 공개하지 않는다. 버림의 존재/공개 top와 비공개 내부를 분리한다. 효과 해결 중이라면 필요한 pending 선택만 보완한다.

**수용 사례:** Supply의 물리적 줄을 바꿔도 pile identity는 같아야 한다. 빈 pile은 ‘안 보임’과 구별될 때만 종료 조건에 사용한다. 공개 top만 보이는 버림을 전량 공개 목록으로 생성하면 실패다. 카드 총수만 같고 개인 deck와 discard가 바뀌면 재개 미충족이다.

## Sagrada

**VERIFIED · 규칙:** 개인 window의 색/눈 제약과 인접 관계, 공용 draft/회차별 round-track, tools 위의 사용 토큰, objectives/개인 favor를 구별한다. draft는 왕복 순서이며 마지막 플레이어는 연속 두 차례다. 여러 잔여 dice가 같은 round 칸을 공유할 수 있다. [Floodgate 공식 SA01 Second Printing](https://floodgategames.com/Sagrada/Sagrada-Rules-Floodgate-Games-SA01.pdf), pp.1–4. 원4인 기본판 기준이며 Remastered와 동일시하지 않는다.

**VERIFIED · 사진:** 전경 창틀의 반복 칸과 입체 주사위, 드러난 빈칸, 뒤쪽 회차 트랙의 주사위, 토큰이 얹힌 도구 후보 카드, 별도 공개 카드/뒷면 카드가 보인다. 주사위는 윗면과 옆면이 동시에 보인다. **UNCLEAR:** 가려진 pattern 이름/인쇄 제약, 뒷면 개인 목표 내용/owner, 전체 draft pool, 왕복 중 진행점, 토큰 소유/개수 일부.

**RECOMMENDATION:** `window instance + oriented row/column → die`를 사용한다. 빈칸을 압축하지 않고 눈은 **윗면**만 기록한다. round-track dice는 회차 회원이며 같은 칸 여러 개를 허용한다. 도구 위 토큰과 개인 favor를 합치지 않는다. pattern 제약과 안 맞아 보여도 도구 효과/관측 오독 가능성을 유보하고 주사위 값을 자동 교체하지 않는다.

**수용 사례:** 기울어진 사진에서도 같은 window 칸/빈칸을 유지해야 한다. 옆면 눈을 윗면으로 선택하면 실패다. 같은 round에 남은 두 dice를 서로 다른 회차로 늘리면 실패다. 현재 회차를 창문 dice 개수로만 산출하면 실패다.

## Lost Cities

**VERIFIED · 규칙:** 중앙 색별 discard, 양편 각자의 색별 expedition, 숨은 draw/hand가 다르다. expedition은 투자 먼저/숫자 증가이며 값이 보이게 펼친다. discard는 top만 보이게 쌓고 그 top을 가져올 수 있다. play→draw 순서를 지켜야 한다. [Thames & Kosmos 공식 691821 ©2018](https://www.thamesandkosmos.co.uk/wp-content/uploads/2020/04/691821_LC_Card_Game.pdf), pp.2–3. 기본5색과 보라 포함6색 변형을 분리한다.

**VERIFIED · 사진:** 중앙 보드와 양편 바깥으로 뻗는 색별 카드 줄이 보인다. 보드 위 겹침 더미와 바깥의 값을 드러낸 줄은 다른 배치다. 손에 든 카드와 손가락이 닿은 뒷면 카드가 있다. **UNCLEAR:** 중앙 겹침 아래 값/층 전체, 가려진 투자 카드 수, draw 깊이, 행동 중 play/draw 완료 지점, 양편과 사람 계정 매핑. 이 사진의 보드 아트는 확보한2018 설명 그림과 완전히 같다고 인증하지 않았다.

**RECOMMENDATION:** 핵심 key는 `side instance + expedition color`이며 중앙 discard는 별도다. 행/열 방향은 사진 회전에 따라 바뀌므로 특정 화면 축을 역할로 고정하지 않는다. 관측된 앞뒤 순서와 가려진 간격을 보존하고, 숫자 증가 규칙으로 누락값을 삽입하지 않는다. discard는 top/층을, expedition은 보이는 모든 카드와 투자 선행을 보존한다.

**수용 사례:** 양편 노랑 줄과 중앙 노랑 discard가 서로 합쳐지면 실패다. 전체 사진을90도 회전해도 같은 side/역할이어야 한다. 겹친 숫자 일부가 안 보이면 부분순서+미상으로 남겨야 한다. 같은 색 전체 목록만 복원하고 top을 잃으면 재개 미충족이다.

## 7 Wonders

**VERIFIED · 규칙:** 개인 city/Wonder 단계/재화, 좌우 이웃 고리, 숨은 draft hand·선택 카드, 공용 discard는 다른 역할이다. 색별 겹침은 효과를 보이게 하기 위한 정리이며 시간순이 아니다. 단계 카드는 뒷면으로 아래에 끼우며 원래 건물 효과로 쓰지 않는다. Age별 전달 방향과 동시 공개의 진행점이 필요하다. [Repos 공식 2020 규칙](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders/en/sev-en02-rules-1716388903zBEZx.pdf), pp.2–8.

**VERIFIED · 사진:** 여러 Wonder 판 주변 색별 겹침 카드, 판 아래 끼운 뒷면 카드, 동전/군사 토큰, 중앙의 떨어진 Age III 뒷면 카드와 손에 가린 부분이 보인다. 전경 `GIZAH (A)` 표기와 구형 카드 연결 글자는2020 Day/Night 아트와 다르다. **UNCLEAR:** 모든 판 경계/카드 소속, 가운데 뒷면의 선택/전달/버림 역할, 떨어진 토큰의 개인/공용 소속, 좌우 자리 전체와 현재 turn/reveal 완료 여부.

**RECOMMENDATION:** 사진은 **구판 후보**로 두고2판 asset에 자동 정식 주소를 부여하지 않는다. [Repos ©2010 원규칙의 외부 보관본](https://world-of-board-games.com.sg/docs/7-Wonders.pdf), pp.2–5/8–10에서 A/B와 공통 구조를 추가 확인했으나 현재 출판사 호스트의 구판 원URL은 접근 실패했다. 이 보관본은 출판사 저작 문서이며 출판사 현재 배포본과 byte 동일 인증은 없다. 카드명/chain/단계 효과는 정확 판본 선택 후 사용한다. 익명 city/board 인스턴스와 토큰 관계를 먼저 보존하고 사람 owner는 유보한다.

**수용 사례:** 같은 색이라도 서로 다른 city는 합치지 않는다. Wonder 아래 카드 앞면이 잠시 보여도 built 건물에 중복 등록하지 않는다. 중앙 뒷면을 최근접 판에 강제 배정하면 실패다. table를 회전해도 자리 고리의 좌우 이웃은 동일해야 하며, 부분 사진만으로 보이지 않는 이웃을 생성하지 않는다.

## 기존 자산 재사용 지점과 확인된 간극

아래는 현재 파일을 직접 읽은 결과다(**VERIFIED · 자산**, 실제 사진 정확도/제품 구현 효과의 인증 아님). 변경은 하지 않았다.

| 게임 | 재사용할 현 자산/정의 | 의미상 보완·검토할 경계 |
|---|---|---|
| Rummikub | `gamepacks/rummikub.ts`, 기존 native 가로 묶음 및 table/rack 사진 영역 | 자유로운 공용 meld, 조커 후보, 턴 중/완료 및 rack 숨김 |
| Hanabi | `restoration-profiles/source/hanabi.json`: fireworks/discard/tokens; art의 불꽃25표시 위치 | `display-grid`는 정식 물리칸 아님. 현 사진 정의에는 hand/draw 영역이 없으므로 전체 재개 의미를 담았다고 하지 않음 |
| Azul | source의 offer/pattern/wall/floor/box-lid; art의 벽25칸·각 줄·floor·공장/중앙/bag | 공장 art의4칸은 공장 정리 표시, 선택에서 개별 칸 의미는 없음. bag/lid 구별·인원/phase·회색벽 분기 |
| Carcassonne | source의 tile-network/track/supply, art의 landscape/점수 트랙 | 실제 타일 variant·회전·내부 지형 segment와 미플 부착이 있어야 tile-network가 게임 지도로 기능함. 50점 트랙 위치만으로 누적 점수 확정 불가 |
| Dominion | source의 supply/play/discard/hand; art의 basic/kingdom/trash/player-zones/resume-state | supply와 Trash 역할 분리; draw는 현 사진 영역에 독립 선언이 없고 `discard player_public`을 내부 공개 권한으로 확대하면 안 됨 |
| Sagrada | source window/round-track/tools/draft; art의4×5 window·pattern·private objective·tools/public objectives | art의 draft9/favor6/tools6 같은 표시 용량을 현 수량/정식 상한으로 강제하지 않음. 도구 토큰과 개인 favor·목표의 역할 세분화 |
| Lost Cities | source expedition/discard/hand; art의 기본5색 discard/expedition | 개인 side 인스턴스를 반드시 분리. art의8손패 자리는 중간 행동의7장을 오류로 만들지 않음. draw와5/6색판본 필요 |
| 7 Wonders | source city/wonder-area; art의 city/Wonder/hand/treasury/military/reserves/chosen 영역 | 이미 있는 `tableZones` 의미를 우선 재사용하되 zone 템플릿은 관측된 board/seat 수의 정답이 아님. A/B 사진에 Day/Night판을 강제하지 않음 |

공통 파일: `game-photo-definitions/index.json`은 요청 영역·공개범위, `gamepacks/restoration-profiles/source/*.json`은 영역 family/관계 힌트, `public/game-art/real-boards/*/board.json`은 표시 자산/일부 정식칸이다. 이름이 같아도 서로 다른 책임이며 어느 하나만으로 사진 소속이 증명되지 않는다. 현재 diff는 이 연구 폴더만 소유하고 타 작업자 파일은 되돌리지 않았다.

## 구현 검토에 넘길 일반 수용 기준

다음은 **RECOMMENDATION · 미실행 사례**다. 이 연구에서 새 판독·제품 테스트·빌드를 수행하지 않았다. 고정 사진 ID/좌표/현재 개수에 맞춘 assertion이 아니라 게임 관계를 검증한다.

1. **사진 변환:** 전체 회전/원근/평행이동 후 원관측 identity가 대응되면 같은 게임 관계가 유지되는가. 사진 x/y를 역할·seat 이름으로 쓰지 않는가.
2. **독립 무리:** 같은 색/같은 이름의 서로 다른 개인판·공장·pile을 가까이 옮겨도 합쳐지지 않는가. 물리적 거리 이외의 근거를 요구하는가.
3. **부분 사진:** 판/더미가 잘리거나 가려지면 모름을 보존하는가. 보이지 않은 정식 칸·실물·owner를 생성하지 않는가.
4. **겹침:** 관측된 앞뒤/부분순서만 복원하는가. 불꽃·버림·expedition·Supply·Wonder 아래의 겹침을 같은 역할로 취급하지 않는가.
5. **면/공개성:** 주사위 윗면과 옆면, 카드 앞면/뒷면, 촬영자와 실제 허용 독자를 분리하는가. 하나비의 본인 제외 열람과 도미니언 discard 내부를 검토하는가.
6. **빈 상태:** 명시 빈칸/빈더미와 화면 밖/가림/미요청을 구별하는가. 빈 Supply와 단순 누락은 다르게 취급하는가.
7. **재개:** 필요한 관계와 실물 보존 지시가 저장→재열기 후 동일한가. phase 불명은 유보하고, 진행점이 확인된 경우 완료 행동을 중복 실행하지 않는가.
8. **판본:** A/B↔Day/Night,5색↔6색, 기본판↔확장/변형, 구판↔2판 카드명이 충돌하면 정확한 차이만 보류하는가. 공통 관계 관찰은 계속하는가.

‘표시된 모든 관측이 남음’은 보존 근거이고, ‘게임 의미 관계가 맞음’은 별도 근거다. 본 결과는 8종의 관계 계약과 리뷰 기준을 인계하며 현재 구현의 수용 통과·새 사진 일반화·전수 정답·사람 검증을 주장하지 않는다.
