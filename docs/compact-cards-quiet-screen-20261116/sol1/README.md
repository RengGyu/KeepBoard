# 압축 카드·접힌 기록 정리 UI 인계

VERIFIED: 제품 소스 9개, 직접 테스트 6개, 작은 테스트 도우미 1개를 동결하고 소유권을 반환합니다. shared/server/profile 및 Sol2 사진 안내 3파일은 수정하지 않았습니다. 유료 호출·전체 suite·build·Git 변경 0회입니다.

- 이름 선언만 제목으로 사용하며 임의 text/enum은 승격하지 않습니다. 주 숫자 1개·보조 숫자 최대 1개, 색띠·미확인 n으로 압축합니다. 전체 값과 규칙 출처는 aria/title 및 기존 편집기에 보존합니다. 긴 이름 줄 최소 폭은 68px, 숫자 제목 줄 기본 최소 폭은 60px입니다.
- 미확정 row/column/pile도 공유 회원 순서 그대로 가로 표시합니다. 닫힌 더미는 한 카드 칩이며 qualified 회원 목록을 보존하고, 펼치면 기존 원 ID 버튼을 각각 한 번 제공합니다.
- 선택 도구는 기본 닫힌 `기록 정리(선택)` 한 곳에 모읍니다. 같은 assertion의 여러 줄은 회원 ID를 union하여 출처별 일괄 연결 한 개만 제공합니다. 연결된 owner 선택은 숨깁니다. 기존 사진·수정·저장·DEV 붙여넣기 경로를 재사용합니다.
- 실제 `photoReadingNotices`/`PhotoReadingNotices`를 소비합니다. 실패 metadata는 현 session/owner/epoch/evidence로 제한하고 다시 찍기는 기존 CameraDialog를 열며 자동 판독하지 않습니다. component는 대소문자 resolver 충돌을 피하도록 `.tsx` 확장자로 import합니다.

## 직접 검사

`npx tsx --test tests/minimal-interaction-ui.test.ts tests/visible-piece-face.test.ts tests/observed-nesting-ui.test.ts tests/observation-first-ui.test.ts tests/game-recognition-ui.test.ts tests/reading-retake-ui.test.ts tests/rule-values-ui.test.ts tests/input-geometry-order-ui.test.ts`: **49/49 PASS, 실패 0**. 압축 필드 상한·동일 숫자 보조 보존·색 글자 제외·값 비말줄임, 미확정 row/column 원순서, 닫힌 회원 40개/펼친 qualified 원 ID 40개, 단일 닫힌 정리 영역·출처별 bulk 연결·연결 owner 숨김, 재촬영 이벤트→기존 카메라, 수동 null·원 receipt·정정 저장/JSON 재열기를 포함합니다. 기존 원값/저장 단언은 유지했습니다.

`node node_modules/typescript/bin/tsc --noEmit -p /Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/sol1/tsconfig.scope.json`: **exit 0**. 소유 소스와 관련 8개 UI 테스트를 시작점으로 전이 import를 검사했습니다. private tsconfig는 실제 workspace node_modules typeRoots를 지정합니다.

`git diff --check -- src tests`: **exit 0**.

REPORTED: 감독의 실제 Chrome 두 크기 3게임 정정·저장·새로고침 6흐름 성공, 다른 실물/receipt 불변. 최신 Machi 390px 검수에서 긴 이름 최소 6자 또는 전체 표시, 기본 행동 요구 0·값 잘림 0을 보고받았습니다. 본인은 Chrome을 별도 실행하지 않았으며 최종 캡처/확장검사/build는 감독 담당입니다. 사진 판독 품질 개선을 주장하지 않습니다.

## 동결 파일

| 파일 | SHA256 |
|---|---|
| `src/pieceFaceValues.ts` | `3de12d1c335fab1011707d05b047910ac8e5d0b899a04a8612b759e2c049e087` |
| `src/GenericPieceArt.tsx` | `b6610b1ffa21e92d2b5154757bf90b285030b33517ec59861d1831c971ca7d9e` |
| `src/piece-face-values.css` | `e557e741bee735e9f899539e0b24eb9b64f08766675e6e43231280d663af8398` |
| `src/stateTemplateView.ts` | `9615626ba7b0ab996359d953f7ea76b0cd21f88858fc3ce053b9576b7030fa48` |
| `src/GameBoardRecord.tsx` | `43babe7c6f73d6cba1d9e8b6f5d7e5a52ebf0969972aa8923d29e181a2d69491` |
| `src/game-board-record.css` | `3754f1cda38f686be7c6cc0641cf0f5359041fa4347eb1c93836bc10cf5a48b9` |
| `src/GameEssentials.tsx` | `94fb526361a40fdff924b718747ed4f84a9bcc3134ebc45b9c98d76c70c4653f` |
| `src/SessionWorkspace.tsx` | `0de5e8c4b0e5cc2ce5df4818d189d9ad51ab1a604813b19603498622122258f2` |
| `src/correction-workspace.css` | `a0c0933bdaaa5139027c1121626fa5c9fcdb55e8deb853ca3f2b6d5d9b6aaff6` |
| `tests/minimal-interaction-ui.test.ts` | `7e1a1ef3e8c50acb53affe1f764fe3a889fbb7ad1360a15f482e254ef50a0600` |
| `tests/visible-piece-face.test.ts` | `63efb000c5e1fd2afedde3abc8743c8a8f7afdeb6e0db3817850367e2d9c1b60` |
| `tests/observed-nesting-ui.test.ts` | `414fde94b4e06cc26c0d27daa132bb9a84e7de6af2bffa3f6082278f16b0b48c` |
| `tests/observation-first-ui.test.ts` | `0866e5389fd06d26eb2faf82d13adcbfaa6e784c0365f1f2259a0fc192e06894` |
| `tests/reading-retake-ui.test.ts` | `7dfdd9db7bd11486b261f03b1ef01e550cbcbbcbed476424a05726f801590a3f` |
| `tests/rule-values-ui.test.ts` | `dc3dd51f8795064b353c36bebce41e186836165f1e37700c2a0269542ca249cf` |
| `tests/helpers/template-pile-ui.ts` | `f5a214562c02c72b552ea98f253a673db8f53ddfe529cdf87dfb076e619fb370` |

비공개 근거: `/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/sol1`의 `before.json`, `delta.patch`, `frozen/`, `inventory.json`, `focused-tests.log`, `typecheck.log`, `tsconfig.scope.json`. 로그·소스 사본·큰 JSON은 저장소에 추가하지 않았습니다.

Inventory SHA256: `cd10369cc05e79249e84d866e941eca08969f97e782553a7553e07f38e140cc7`.

## 감독 후속과 동결 경계

REPORTED: 감독의 확장 clipboard 회귀에서 `releaseTier: photo`·generic·기록 없음인 경우 GameEssentials가 마운트되지 않아 업로드 실패 재시도 도구가 사라지는 경계를 발견했습니다. 감독이 SessionWorkspace의 도구 이동 조건을 `generic && drawing`으로 제한하는 별도 후속 수정·재검사를 소유합니다. 위 worker inventory와 private 동결 사본은 이 후속 이전 상태이며 변경하지 않았습니다. worker는 제품·테스트 추가 수정 없이 인계를 종료합니다.
