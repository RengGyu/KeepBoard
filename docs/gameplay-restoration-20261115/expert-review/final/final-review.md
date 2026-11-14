# 동결 구현 의미 검토

검토한 제한 사례에서 material semantic defect는 발견되지 않았다. **VERIFIED 6건, UNCLEAR 2건(아줄 주소)**이다. 이 분류는 명시 정정 뒤의 표시 동작에 대한 판단이며 자동 판독 정확도·원사진 전수 정답·독립 인간 인증이 아니다. 기존 게임 요구와 사진 대응 기준은 바꾸지 않았다.

## 근거 범위

- **VERIFIED — 소스:** Sol1 8 / Sol2 25개 inventory 항목의 SHA가 일치한다. pack cue → 요청 → strict decoder → planner → 기존 body/정정 경로를 직접 읽었다. [evidence-pin.json](evidence-pin.json)에 소스·입력·snapshot revision·캡처 SHA를 고정했다.
- **VERIFIED — 제한 재현:** 원답에 export한 명시 정정 partition을 연결해 실제 `projectRestorationScene`/`resolveSceneDisplay`로 재투영했다. source-qualified assertion/piece/evidence ID를 대조하고 네 게임의 마지막 명령 undo를 메모리 clone에서 실행했다. [bounded-replay.json](bounded-replay.json), [review.mts](review.mts).
- **VERIFIED — 화면:** 제공된 실제 앱 캡처 12장(원답8 + 정정4)을 직접 확인했다. 원답의 역할 미정 상태와 정정한 소수 실물만 달라지는 화면을 구분했다. 별도 브라우저/HTTP/기기 조작은 하지 않았다.
- **VERIFIED — 합성 회귀:** 기존 decoder/UI 테스트 중 3개를 선택 실행해 모두 통과했다. [focused-synthetic-tests.log](focused-synthetic-tests.log). 합성 이웃/더미 입력의 경로 검증이며 실사진에 그 관계가 관측됐다는 증거가 아니다.
- **REPORTED — 저장 동작:** 감독 manifest의 실제 명령·rawRecordSHA·commit/reopen/resume 성공. export JSON 재투영과 메모리 undo는 직접 확인했지만 live 저장 조작과 저장소 raw 비교는 독립 재실행하지 않았다.

실행 설정은 actual/effective/runtime `gpt-6.1-sol / high`, Normal(default)로 직접 재확인했다. [runtime-pin.json](runtime-pin.json).

## 동일 bounded 사례 판정

| 사례 | 판정 | 직접 확인한 의미와 한계 |
|---|---|---|
| HAN-1 | VERIFIED | 선택한 빨강4·초록2만 공용 불꽃 역할에 들어가며 별도 색 lane으로 표시된다. lane meaning은 display-only이고 실제 더미/물리 순서로 표시하지 않는다. |
| HAN-2 | VERIFIED | 고립 빨강1만 discard로 분리된다. 같은 빨강인 p3는 fireworks에 남고 나머지 역할을 일괄 변경하지 않는다. 마지막 역할 정정 undo도 메모리에서 확인했다. |
| AZU-1 | UNCLEAR | 네 타일 wall 역할은 반영된다. quad+localUp으로 수용 가능한 frame이나 template-positions가 없고 cell gap이 남는다. r1c1..3의 실제 주소 수용은 실행되지 않았다. |
| AZU-2 | UNCLEAR | p16·p21 두 파랑의 entity ID는 다르며 합쳐지지 않는다. r2c2 주소 및 빈 r2c1 유지의 실제 frame/cell 시연은 없다. |
| CAR-1 | VERIFIED | p30 map 역할만 정정되고 p4 follower의 역할·feature 연결은 미상이다. 실제 tileNeighbors=0, network components=0이며 연결 지도를 생성하지 않는다. |
| CAR-2 | VERIFIED | p33 한 follower만 track으로 이동한다. 원 literal follower의 색/자세를 사용하고 다른 실물·점수값·사람을 새로 만들지 않는다. |
| DOM-1 | VERIFIED | DUCATO3·PROVINCIA6은 각각 별도 singleton visible-pile이다. 보이는 윗장 하나라는 뜻이며 예상 하부·더미 총수를 생성하지 않는다. |
| DOM-2 | VERIFIED | 중앙 TENUTA1과 전경 TENUTA1의 기존 ID가 분리 유지되고 어느 explicit supply pile에도 자동 편입되지 않는다. 전경 역할·owner는 미상이다. |

각 사례의 원 bbox·원 출처·assertion/piece ID와 source-qualified 표시 ID는 [final-review.json](final-review.json)에 기록했다. 원사진 대응과 게임 역할의 근거는 동결 [bounded-cases](../bounded-cases.md)를 참조한다. 사진 대응은 제한 실물의 기존 대응이고, 불꽃/버림/Supply 등의 역할 후보는 사진+공식 규칙의 추론을 확인했다고 **가정한** 시연이다.

## 화면이 뒷받침하는 범위

하나비 정정 화면은 빨강4·초록2를 공용 불꽃의 별도 색 lane에, 빨강1을 공개 버림에 둔다. `색별 모아보기 · 실제 순서와는 달라요`가 있어 물리 더미/순서로 승격하지 않는다. 원답은 역할 미정이며 나머지 실물의 역할을 자동 채우지 않는다.

아줄 정정 화면의 네 타일은 벽 역할에 들어가지만 사진 배열이다. 유효한 외곽·방향·칸 정정을 실행하지 않았으므로 **r1c1..3, r2c2와 빈 r2c1 보존의 실제 주소 수용은 UNCLEAR**다. 기존 bbox frame이 3개 있다는 사실은 주소 확정 근거가 아니다. 같은 파랑 ID 둘은 별개로 유지한다.

카르카손 정정 화면은 p30 지도 타일 한 개와 p33 점수판 말만 역할을 구분한다. actual `tileNeighbors=0`, planner network component=0이며 사진 fallback을 유지한다. manifest의 `tile-network:1`은 구조 객체 수로, 연결 지도 하나의 완성이 아니다. p4 follower의 정확 feature 부착·점수·사람은 미상이다. 넓은 bbox 관측을 여러 이웃 타일로 분할하지 않았다.

도미니언 정정 화면의 두 공급 더미는 각각 보이는 윗장 한 관측이다. `같은 더미 · 관측 1개`와 `내부 순서·숨은 총수 미확정`을 함께 표시한다. DUCATO/PROVINCIA를 두 별개 더미로 유지하며 중앙·전경 TENUTA는 동명이라는 이유로 합치지 않는다. 전경 카드 역할/사람도 미상이다.

## 구현 경로와 과잉 확정 경계

`shared/restorationProfile.ts`의 역할 cue를 `server/hostedObservation.ts::prepareHostedObservation`가 선택 범위에 넣는다. 공개 촬영 영역과 owner_private를 구분하고 scene/v2 opt-in을 유지한다. 요청 area/field는 실제 역할의 증거가 아니다. `shared/sceneReading.ts::decodeSceneReading/validateStoredSceneReading`는 protocol/profile/source/literal ref를 검증하고 source transform을 한 번 적용한다. v2 이웃 축·방향 증거가 없으면 null로 남긴다.

`shared/roleStructure.ts::planRoleStructure/planTileNetwork`와 `shared/sceneDisplay.ts::resolveSceneDisplay`는 기존 native/canonical/manual body를 재사용한다. source 호환 실물의 semantic lane, explicit visible pile, frame 조건을 만족하는 칸, 증거 있는 이웃을 각각 다룬다. `server/restorationState.ts::applySceneCommands`의 subset 역할/구조 정정과 `src/RestorationSceneView.tsx`의 label은 해당 조건과 미정 부분을 구분한다. 제한된 검토에서 사진밖 실물·가린 총수·정확 사람·미상 판본을 새 관측 사실로 채운 반례는 발견하지 못했다.

루미큐브·사그라다·로스트시티·세븐원더스 원답 캡처는 기존 native/canonical/추정 표시가 보존되는 맥락 확인만 했다. 새 bounded 사례나 정확도 분모에 넣지 않는다. 사진 줄을 합법 meld로, 사그라다 18칸 표시를 새 판독 성공으로, 로스트시티 양측을 실제 사람으로, 구판 GIZAH(A)를 현행판으로 인증하지 않는다. 세븐원더스 대형 캡처는 축소 상태에서 모든 라벨을 읽은 검토도 아니다.

## 남은 유보와 검증 기록

아줄 실제 주소 수용/지속성, 카르카손 실제 이웃·feature 연결, 역할 후보의 독립 인간 확인, 판본과 private 정보는 이 자료로 확정할 수 없다. 실행 속도·모바일 사용성·실기기 성능·전체 판독 품질도 측정하지 않았다. 이 유보는 기준을 낮춰 성공 처리하지 않았으며 material 결함이나 새 선행 마일스톤으로 확대하지 않았다.

원본 view/photo와 동결 expert/bounded 자료의 SHA는 그대로다. 메모리 재투영 및 마지막 명령 undo에서 raw assertion digest가 변하지 않는다. 첫 자체 probe의 `frames.length===0` 가정은 legacy bbox frame을 무시한 오류여서 `수용 가능한 quad+localUp 없음`으로 바로잡았다. 수정한 probe와 선택 회귀가 통과했으며 이 probe 오류를 제품 실패로 집계하지 않았다.

현재 권한에 따라 산출물만 `expert-review/final/**`에 작성했다. 제품·원답·동결 기준·PROJECT_CONTEXT는 수정하지 않았다. material defect 목록은 비어 있으며, 위 유보를 해결했다고 주장하지 않는다.
