# 압축 면 일반화 점검 · 2026-11-16

**공통 표시 규칙을 수정하고 같은 입력으로 전후를 확인했다.** 유료 호출·배포·재채점0. 판정 shared/server/프로필·원 계약397파일과 실제8저장본의 원 assertion/사진 SHA는 불변이다. 기준 커밋 `e914be9`.

## 1. 전 카탈로그 합성 렌더

120개 사진 정의 중 공통 readout117개를 검사했다. 카탄·루미큐브·스플렌더3개는 전용 경로여서 분리했다. 421종류×4조건=1,684사례를 실제 `pieceFaceValues → compactFaceContent/compactFaceForPiece → GenericPieceArt`로 렌더했다. enum첫옵션·숫자3·텍스트속성라벨을 사용하며 범위 밖 숫자는 계약 범위 안으로 제한하고 대체 내역을 기록했다. 이름 개념이 있는 종류215개, 뒷면 지원169개이며 미지원 조건도 삭제하지 않고 적용불가로 기록했다.

| 조건/집계 | 적용 분모 | 전 → 후 | 해당 게임 수 전 → 후 |
|---|---:|---:|---:|
| 전체 채움: 알려진 속성이 있지만 압축 본문이 빔 | 421종류 | 195 → 25 | 96 → 22 |
| 이름만 미확인: 알려진 값이 있지만 ‘이름 미확인’만 표시 | 215종류 | 77 → 7 | 72 → 7 |
| 모든 속성 미확인: 알려진 값 수 | 421종류 | 0 → 0 | 추정 승격 없음 |
| 지원 뒷면을 미확인으로 표시 | 169종류 | 169 → 0 | 113 → 0 |

전체 채움의 카드112종은 전후 모두 빈 본문0이고, 비카드309종의 빈 본문이195→25다. 뒷면은 카드112종·기타57종 모두 명시 뒷면으로 표시된다. [게임·종류별421행 표](COMPONENTS.md).

합성4조건은 서로 독립된 단일 표본이다. 단일 표본으로 종류 전체의 값 분포를 검증했다고 주장하지 않는다. 같은값/다른값/미독이 섞인 여러 실물의 분포는 별도 직접 테스트로 검사했다. 텍스트에 실제 이름 대신 라벨을 넣은 검사이므로 사진 판독 정확도나 실제 색 인식 수치가 아니다.

### 숨겨진 텍스트 상위

전체 채움421종류에서 속성ID별 집계다. 숨김이 곧 결함을 뜻하지 않는다. 실제 이름이 있으면 보조 종류·면 라벨은 상세에 남기며 색은 제목으로 쓰지 않는다.

| 속성ID | 숨긴 종류 수 전 → 후 |
|---|---:|
| observedColor | 206 → 206 |
| printedName | 103 → 0 |
| cardType | 51 → 51 |
| sideLabel | 47 → 47 |
| itemType | 27 → 8 |
| tokenType | 19 → 3 |
| pieceType | 18 → 5 |
| resourceType | 17 → 3 |
| markerType | 15 → 0 |
| tileType | 9 → 9 |

남은 빈 합성 면25개는 모두 `observedColor`를 포함한다. 지정 합성 텍스트인 ‘사진에서 본 색·재질’은 CSS 색으로 변환되지 않으며 이름으로 승격하지 않는다. 일부 종류명과 같은 텍스트도 의도적으로 억제했다. 남은 이름 미확인7개는 복합 marks 또는 종류명/색 선언과 같은 값이다. 원 속성은 상세에 유지한다.

## 2. 실제 다른 게임 8저장본

`docs/real-photo-review-20261110/review.json`의 원8응답/402관측을 현재 제품에 그대로 열었다. Chrome390×844, DSF2. HTML압축면318개+사그라다 전용SVG주사위26개+루미큐브 native58개로 구분했다. 촬영·판독·관측값 재해석은 없다.

행동 요구는 저장·탐색·카드 상세/선택 접힘을 제외한 기본 상태 입력/연결/사진 안내/묶음 고치기다. 닫힌 영역은 제외한다. 이름/값 잘림은 DOM의 가로 또는 세로 overflow 검사다. 수평 값 넘침은 전후 모두0이며, 아래 값34개는 세로 line box 넘침이다. 글리프의 실제 손상 픽셀 수를 뜻하지 않는다. 빈 면은 텍스트·숫자·색·뒷면 정보 없이 미확인만 남는 면이다.

| 게임(관측) | 행동 요구 | 값/이름 넘침 | 빈 면 | 페이지 높이px | 390×844 캡처 |
|---|---:|---:|---:|---:|---|
| 루미큐브(58) | 0→0 | 0/0→0/0 | 0→0 | 2579→2579 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/rummikub-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/rummikub-390-viewport.jpg) |
| 사그라다(27) | 3→3 | 0/0→0/0 | 1→1 | 1409→1409 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/sagrada-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/sagrada-390-viewport.jpg) |
| 하나비(35) | 1→1 | 0/0→0/0 | 1→1 | 1409→1409 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/hanabi-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/hanabi-390-viewport.jpg) |
| 아줄(22) | 4→4 | 0/0→0/1 | 11→10 | 1409→1409 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/azul-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/azul-390-viewport.jpg) |
| 카르카손(43) | 3→3 | 0/0→0/0 | 9→6 | 1465→1465 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/carcassonne-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/carcassonne-390-viewport.jpg) |
| 도미니언(49) | 3→3 | 0/2→0/2 | 43→34 | 1465→1465 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/dominion-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/dominion-390-viewport.jpg) |
| 7원더스(117) | 7→7 | 16/1→0/1 | 19→1 | 1409→1409 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/seven-wonders-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/seven-wonders-390-viewport.jpg) |
| 로스트 시티(51) | 9→9 | 18/0→0/0 | 16→9 | 1465→1465 | [전](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/before/lost-cities-390-viewport.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/after/lost-cities-390-viewport.jpg) |

행동 요구 총30→30(첫 두 화면28→28), 값 넘침34→0, 이름 넘침3→4, 빈 면100→62. 최종 모든 값의 카드 내부 조상 clipping0이다. 새 이름 넘침1건은 아줄의 이전에 숨겨진 `colored patterned side` 텍스트가 표시된 경우다. 이름 최대2줄·전체 aria/title은 유지하며 말줄임을 감추지 않았다. 카드 텍스트가 이름 미확인뿐인 면은177→143개이며, 이 중 색띠가 있는 면은 빈 면에 포함하지 않는다.

명시 뒷면37개(카르카손3/도미니언9/7원더스18/로스트 시티7)를 실제 화면에서 확인했다. 100→62 개선38개 중37개는 뒷면, 나머지1개는 아줄의 식별 면 라벨이다. 원래 읽히지 않은 이름을 복원한 것으로 해석하지 않는다. 전체 페이지 캡처도 같은 private before/after 폴더의 `<game>-390.jpg`에 보존했다.

## 공통 규칙과 과적합 판단

- 실제 선언 이름 → 다른 visible 식별 텍스트/enum → 이름 미확인 순서다. 색/숫자를 이름으로 만들지 않는다. 구성물 id/name/kind와 같은 값은 대체 제목에서 제외한다.
- 같은 종류의 후보값을 아는 실물2개 이상이 모두 동일하면 대체 제목을 억제한다. 미독/뒷면은 다양성 근거가 아니다. 단일 known만으로 균일함을 단정하지 않는다. 실제 이름은 항상 우선한다. 현재 표시 범위의 qualified 실물 전체를 한 번 집계하며 다른 소유자의 값을 조회하지 않는다.
- `face:back`은 압축 면에서 앞면 속성과 미확인 배지보다 우선한다. 원값·수동 null·원ID·receipt는 그대로다. 상세의 기존 raw 표시는 유지했다.
- 숫자의 공통 scene CSS clamp만 교정했다. 게임별 코드 분기는 추가하지 않았다.

기존 ‘이름·숫자만 표시’ 규칙의 손실은 한 게임에 국한되지 않았다. 합성에서 빈 본문이96게임, 이름만 미확인인 사례가72게임에 나타났고, 공통 수정으로 각각90게임/65게임에서 해당 사례가 줄었다. 뒷면 누락은113게임에서 확인됐다. 실제8저장본에서는4게임의 명시 뒷면이 고쳐졌고, 식별 텍스트 복구는1게임에 그쳤다. 따라서 **기존 표시 규칙의 일반화 결함은 확인됐고, 수정의 실제 사진 일반화 품질은 아직 제한적으로만 확인됐다.** 동일한1,684입력 SHA를 사용했고 결과에 맞춰 입력·집계 조건을 변경하지 않았다.

## 회귀·검증

| 확인 | 결과 |
|---|---|
| 고정 아줄/사그라다/하나비/코드네임 | 25 / 15 / 5 / 25의 기존 바인딩·값·basis·미확인 signature 유지 |
| 루미큐브 | 기존17묶음·58원ID, loose0 유지 |
| 마치코로/바퀴벌레 포커 | 기존40/21고유 원ID 유지, 관련 UI 원ID 선택/저장·재열기 단언 유지 |
| 젝스님트 | 기존4줄·20원ID, y축·rule-direction·오름차순·숫자위반0 유지 |
| 원 입력 | 보호397파일·사진8/원assertion8 SHA 불변, 합성1684개 inputSHA 동일 |
| UI 직접 검사 | 지정 npx57/57 PASS(신규8+관련49) |
| 감독 보완 | npx29/29 PASS; 감사 실제 재실행5/5 PASS(감사 worker5와 중복 합산 안 함) |
| 최종 빌드 | npm run build 통과(타입 포함), 기존500kB 청크 경고 유지 |

확장 실행했던 `tests/restoration-scene-ui.test.ts`에는 기존 문구 단언3건이 실패한다. 해당 groupLabel/unknown문구는 기준 소스와 동일하고 테스트는 수정하지 않았다. 전체 suite 통과라고 보고하지 않는다. 자세한 실패·제한은 [Sol1 인계](sol1/README.md), 감사 재현은 [Sol2 인계](sol2/README.md). [증거 경로·SHA](EVIDENCE.md), [읽을 diff](REVIEW_GUIDE.md).

## 남은 문제

1. 실제 화면에는 빈 면62개, 이름만 미확인143개가 남는다. 새 값 판독은 하지 않았다.
2. 기존8화면의 행동 요구30개와 이름 말줄임4개는 남는다. 이번은 식별 표시·뒷면·숫자 CSS 범위다.
3. 구형 scene 문구 테스트3건은 기존 기대값과 불일치한다.

실폰 Safari·새 판독 정확도·새 사진의 일반화 품질은 이번 범위 밖이다. 로그·소스 사본·큰JSON·캡처는 Git 밖 private에만 보존한다.
