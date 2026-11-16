# Sol2 — 구형 scene 제어·진단·더미 표시 인계

**전체 `npm test` / `npm run build`: 감독 통합 게이트 대기, 본인은 실행하지 않음.** 본 카드의 전체 검사 금지·root 소유권에 따라 직접 검사만 수행했다. 아래 결과는 소스 동결 인계이며 전체 제품 완료 판정이 아니다.

VERIFIED: BASELINE COMPLETE 통지 뒤 담당 제품4파일·테스트3파일을 수정하고 동결했다. `src/RestorationSceneView.tsx`, `restoration-scene.css`, `GameEssentials.tsx`, `game-essentials.css` 외 제품 쓰기0. 원 shared/server/profile/판정/geometry·receipt·값·ID·owner 경계 변경0, paid/키/Git/배포0.

- 제목·집중 버튼·닫힌 **판 도구** 한 줄로 정리했다. 차례·메모/보관/구역 이동/처음 위치/길잡이는 같은 handler와 native details 안에 유지한다. 기본 닫힘이며 키보드·터치로 열 수 있다.
- 생성된 ‘역할 미확정’, ‘기준판/위치 미확정’, 판 위치 확인·숨은 총수·부착 문제·충돌·순서 사실은 닫힌 진단에 보존했다. 기본 summary는 ‘배치 상세/영역 상세/표시 상세’로 중립화하고 역할 미상 제목은 ‘사진의 실물’로 표시한다. 알려진 선언 역할·편·색·실물 이름은 유지한다. 원 claim/질문 정책은 수정하지 않았다.
- scene 표시 `visible-stack` 또는 `pile-collection`의 사진/미배치 part는 기존 **TemplatePileChip**을 재사용한다. 구성물·qualified ref가 있고 부착 하위가 없는 part만 해당한다. canonical/manual/map/기존 격자 part를 접힌 더미로 대체하지 않는다. 더미 전용 영역/묶음은 가로 행, 각 칩은 전체 너비 상자 없이 표시한다. 명시 윗장만 기존 chip 첫 표시로 전달하며 나머지 원 회원·raw 순서를 저장 변경하지 않는다.
- 더미의 접힘 대표·펼친 원 회원·선택 뒤 닫힘은 기존 chip/Modal 경로다. 제목 보기→기존 SceneGroupControls와 revision-qualified SceneCommand, 원 실물 편집→dirty answer+command 단일 PATCH는 유지한다.
- 더는 필요 없는 scene/GameEssentials population 수집을 제거했다. 실제 compact wrapper의 metadata 기본 context와 기존 공통 면을 소비하며 selector/칩을 복제하지 않았다.
- GameEssentials의 중복 위 여백·제목을 줄이고 portrait scene pan 최소 높이를52svh로 두었다. 이는 CSS 의도이며 픽셀 합격 증거가 아니다. 사진 단위 안내 컴포넌트는 변경하지 않았다.

## 직접 검사

`npx tsx --test tests/restoration-scene-ui.test.ts tests/scene-path-unification.test.ts tests/gameplay-structure-ui.test.ts tests/observation-first-ui.test.ts tests/observed-nesting-ui.test.ts`

VERIFIED: 최종 **46/46 PASS, 실패/취소/skip0, 10,083.843ms**, 담당 diffcheck PASS. 기본 닫힌 진단에서 상태 문구가 보이지 않으나 펼치면 원 사실이 남는 회귀, 메뉴 handler, 두 더미의 모든 qualified 회원 정확1회·펼침/선택, source/raw/수동값 불변을 추가했다. 기존 pan/초기 위치/구역 이동/집중 복귀·4×5·정정/단일 PATCH·undo·순서/중첩·구형 receipt 검사도 유지했다.

처음41/44(3실패)는 이전 ‘배치 근거’ 제목, 필수 population context, 모든 더미 회원의 항상 펼침을 기대한 UI 단언이었다. 제목·context 기대만 새 표시 계약으로 갱신하고 원 ID 보존 검사는 기존 실제 chip을 펼쳐서 동일 분모로 유지했다. 새 회귀 추가 뒤44/46(2실패)는 생성 presentation label에 남은 ‘기준판/위치 미확정’과 합성 fixture의 남은 기존 격자였다. 생성 상태 fragment를 진단으로 보존하고, 기존 배치를 보호하도록 collapse 대상을 사진/미배치에 제한했다. 최종46/46 로그를 별도로 보존했다. 첫 sandbox tsx 시도는 IPC EPERM으로 테스트 시작 전 종료됐고 허용 실행으로 확인했다.

REPORTED: 감독 중간 Chrome Dominion portrait 상태 요구0, 보드 viewport 비율 .415→.590, 기존 사진 예외 안내1/버튼2 유지. 이는 감독의 중간 관찰이며 본인 직접 픽셀 확인/최종11×2 결과가 아니다. 전체11 비율·사진 안내3·실제 정정/저장·전체 test/build는 root가 최종 확인한다. 실폰·새 판독 정확도는 미검증이다.

## 첫 동결 소스 (아래 기본 더미 경로 후속이 3파일을 대체)

| 파일 | SHA256 |
|---|---|
| src/RestorationSceneView.tsx | fd6c25d860f5b4cecbcf6133909e9102d3c46f908c051d6326a49d1c226f88cc |
| src/restoration-scene.css | c8a6a90f3bc1a0433f14b8c1cc8b09ffe2f2890972ffd3b35b2f91dcc92019b2 |
| src/GameEssentials.tsx | 623c093a9084dd3448d2b99be42b53b579109d516a20dbb89e1368357ddd40c2 |
| src/game-essentials.css | 055308b2cf5e4724adde677224b855cd6da7299dbeade113ddee9668279ee209 |
| tests/restoration-scene-ui.test.ts | ea096e1e0fb4f5e503bf42aedb5bfaf6cd2a38fbd60c3fb8492dad30789c4b4f |
| tests/scene-path-unification.test.ts | 641522eb0dd67e990117516db2a7d5b830286f579ae145f84fc1f6a0acece6ec |
| tests/gameplay-structure-ui.test.ts | 9131c30e2ae4c4f0bf148ec4e331fda2d65a827e2353b561eb807a633e211dc7 |

private `/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/sol2/`의 before/after 소스 사본, `sol2.patch`, `initial-focused.log`, `second-focused.log`, `final-focused.log`, `source-inventory.json`에 보존했다. source inventory SHA는 `4da44e72feeb96e032a559fd174f8b6401f803233bd6122643dd0f29e1af72f1`이다. 추가 제품 쓰기 없이 소유권을 반환한다.


## 기본 templateDisplays 더미 경로 후속 — 재동결

FAILED → VERIFIED: 감독 최종 Chrome에서 Cockroach 기본 화면은 scene이 아닌 `templateDisplays`8개였고, 첫 동결에서는8개의 전체 너비 상자가 남았다. 따라서 앞의 scene-only 더미 보완만으로 사용자 수용 조건을 충족하지 못했다. 지정 GameEssentials/CSS·직접 테스트만 다시 열어 교정했다.

모든 display가 asset/relative 판이 아니고 모든 기존 cell이 `pile:true`이며 live 회원이 있는 경우에만, 기존 label 위에 **동일 TemplatePileChip**을 한 가로 scroll row로 놓는다. 새 pile 추론·원 회원 합침·원값/순서 변경0이며 혼합/일반 fixed/rule 경로는 기존 GameBoardRecord를 그대로 사용한다.

VERIFIED: `npx tsx --test tests/observation-first-ui.test.ts tests/scene-path-unification.test.ts` **12/12 PASS, 실패/취소/skip0, 4,617.118ms**, diffcheck PASS. 추가한 actual GameEssentials(default) 회귀는 명시8더미·원10회원의 default row/label/기존chip 단일 표시, 접힘8·펼침10, qualified 원실물 선택→기존 editor→단일 저장→JSON reopen, 타 실물·원receipt 불변을 확인한다. 앞의46/46과 중복되므로 합산하지 않는다.

REPORTED: 감독 actual Chrome에서8칩 x33,193,353,… / 같은 y217.039 / 폭148px, 전체 너비 상자 제거를 확인했다. 최종11×2·사진 안내·전체 test/build는 계속 감독 게이트이며 worker 추가 suite/type/build0이다.

| 후속 대체/추가 파일 | 최종 SHA256 |
|---|---|
| src/GameEssentials.tsx | b32abe07ed83b95f7005397573c8210774eab72ca3930d6217fcd4b232d8462a |
| src/game-essentials.css | c07f5e1c2f3c1ffa4e6a86686a9406c8743ac3d0c40812afead8b38fa265ddaa |
| tests/observation-first-ui.test.ts | f250896b773f08975c200b42312c4238757e418d7ad681c48859caefaef43856 |

이외 첫 동결 source SHA는 그대로다. 기존 private 산출물은 덮지 않고 `followup-template-piles/`에 후속 소스/직접 로그/인벤토리를 별도 보존한다. 소스를 재동결하고 소유권을 반환한다.
