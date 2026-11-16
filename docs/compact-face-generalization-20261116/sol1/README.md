# 공통 식별 표시·뒷면·숫자 잘림 인계

VERIFIED: 허용 src 6파일과 직접 테스트 2파일을 동결하고 소유권을 반환합니다. shared/server/profile/원값/receipt/ID/판정/사진 안내는 변경하지 않았습니다. 유료 호출·전체 suite·build·Git 변경 0회입니다.

## 실제 접점

`src/pieceFaceValues.ts`의 실제 export:
- `CompactFacePopulationItem {piece, requestedPropertyIds?, effectiveValues?}`
- `CompactFaceContext {componentId, componentNames, peers}`
- `compactFaceContexts(pack, population): ReadonlyMap<string, CompactFaceContext>`
- `compactFaceContent(rows, card, context?, face?)`: 기존 title/main/auxiliary/unknowns에 back/identityText 추가
- `compactFaceForPiece(pack, piece, {requestedPropertyIds?, effectiveValues?, context?}={})`: 동일 결과와 rows

GenericPieceArt의 optional `displayContext`, GameBoardRecord/TemplatePileChip/Surface의 optional `compactDisplayContexts`로 소비합니다. GameEssentials는 현재 scope의 templateDisplays 전체 qualified assertion+piece를 중복 제거하여 한 population을 전달합니다. RestorationSceneView는 실제 표시 parts의 qualified 회원 전체로 생성합니다. 다른 owner/private 자료는 새로 조회하지 않습니다. 독립 legacy 호출은 optional context 없이 선언 종류와의 동일성만 계속 검증하며 단일표본을 uniform으로 단정하지 않습니다.

## 표시 규칙

- 선언된 실제 이름이 우선이며 이름 자체가 동일하거나 구성물 종류와 같아도 숨기지 않습니다. 이름이 없을 때만 알려진 visible text/enum을 선언 우선순위로 선택합니다. 구성물 id/name/kind와 같은 fallback, 색/suit 선언(인식되지 않은 문자열 포함), 숫자 속성은 제목으로 승격하지 않습니다. 카드 외 방·역할 표기도 같은 함수로 선택하며 토큰/주사위에 새 이름 미확인 placeholder를 붙이지 않습니다.
- **감독 최신 정책으로 기존 complete-allknown 해석을 대체**했습니다. 같은 종류의 해당 속성에서 알려진 값이 2개 이상이고 모두 같으면 fallback을 숨깁니다. 모름/누락/뒷면은 다양성 증거가 아닙니다. 1 known+unknown은 uniform 증거 부족으로 허용하고, 서로 다른 known+unknown도 허용합니다. 실제 이름 우선은 그대로입니다. 데이터 분포만 사용하고 게임 분기는 없습니다.
- 현재 effective/manual의 exact `face: back`이면 압축 면과 관측 순서가 있는 더미 대표에 ‘뒷면’만 표시합니다. 앞면 숫자·색·미확인 배지는 숨기지만 원 readout은 불변입니다. noncompact·ruleEffective=false의 상세는 이전 raw pieceFaceValues 경로를 유지합니다.
- 기존 주값 1개/보조 최대 1개·색띠를 유지합니다. scene의 generic strong clamp를 숫자 속성 선택자로 덮어 overflow visible/line-height 1.25를 적용하고 숫자 제목 높이를 최소28px로 둡니다. 패널/배치 좌표·순서·viewport 크기는 바꾸지 않았습니다.

## 검사

`npx tsx --test tests/compact-identity.test.ts tests/minimal-interaction-ui.test.ts tests/visible-piece-face.test.ts tests/rule-values-ui.test.ts tests/observed-nesting-ui.test.ts tests/observation-first-ui.test.ts tests/game-recognition-ui.test.ts tests/reading-retake-ui.test.ts tests/input-geometry-order-ui.test.ts`: **57/57 PASS, 실패 0**(신규8 + 기존 관련49). 혼합/동일/동일2+unknown/known1+unknown/혼합+unknown, 이름 우선·kind equality·비카드·미인식 색 제외, 뒷면의 모순 앞면값/unknown 숨김, 현재 manual null, raw 상세, 더미/qualified ID 선택·JSON 재열기, 실제 GameEssentials 여러 줄 population/다른 owner 제외, 숫자 cap/CSS override를 포함합니다. 기존 저장·receipt 단언은 유지했습니다.

`node node_modules/typescript/bin/tsc --noEmit -p /Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/sol1/tsconfig.scope.json`: **exit 0**. 소유 src와 직접 관련 UI 테스트의 전이 import 제한 검사입니다. `git diff --check -- src tests/compact-identity.test.ts tests/minimal-interaction-ui.test.ts`: **exit 0**.

확장해 실행했던 `tests/restoration-scene-ui.test.ts`에는 이전 문구 단언 3건(71/77의 관측편,109의 ? aria)이 남아 있어 그 호출을 전체 PASS로 보고하지 않습니다. 초기 확장 호출은 48개 중42 PASS/6 FAIL(자체 fixture3+기존문구3)이었고 자체 fixture는 최종57에서 교정했습니다. 기존3은 수정하지 않았으며 정확한 이름·예상/현재·baseline source line 동일 SHA를 private `existing-scene-failures.json`에 기록했습니다. 감독이 해당 범위를 확인했습니다.

실제 8화면 Chrome과 안정된 자산 로딩 후 숫자 픽셀 측정·최종 build·Sol2 after audit는 감독 담당이며 본 worker는 실행하지 않았습니다. CSS 직접 회귀는 실제 픽셀 검수를 대신하지 않습니다. 사진 판독 정확도 향상을 주장하지 않습니다.

## 동결

| 파일 | SHA256 |
|---|---|
| `src/pieceFaceValues.ts` | `cd4dffd5bd2919b54b23759197bc81523461e25f32ceafcad418fd02fc56baf0` |
| `src/GenericPieceArt.tsx` | `e8e2d391abc084281ca0b183edf0afe08cd8b327fb38354a2c3de23b221d3ce1` |
| `src/piece-face-values.css` | `77c171be3155eec59082987348358e5e31967c344f30a4d319d3a4e4da8cdd11` |
| `src/RestorationSceneView.tsx` | `96d2aab6c147e344c9d45cec33e5ead6835eb6b817aae09a47735763deb8ef9f` |
| `src/GameBoardRecord.tsx` | `75ac1baa0e812899079d0a1778d92704083f4b60dc064ccc3c762f12ccfc6111` |
| `tests/minimal-interaction-ui.test.ts` | `5394a6cd76c74cdf67f82cfaf783f76cccd0b511532a24f03a9931e052194239` |
| `src/GameEssentials.tsx` | `4513d6602a4d8b33604bf7dd5ea994b1b07c8a2d10d9929b0cd3a49cd437a7e3` |
| `tests/compact-identity.test.ts` | `cba0803ff88b90adb2a118e73836d3e5cf6f711be406c8a1fc31365c9fec38ee` |

Inventory SHA256: `53b6f5fba0214068894ae761d8e3c16ddcb057988e985a5b586da65a74ef3ff8`.

비공개 근거: `/Users/jeonggyuju/KeepBoard-private/compact-face-generalization-20261116/sol1` (`before.json`, `delta.patch`, `frozen/`, `inventory.json`, `focused-tests.log`, `typecheck.log`, `tsconfig.scope.json`, `existing-scene-failures.json`). 로그·소스 사본·큰 JSON은 Git에 추가하지 않았습니다.
