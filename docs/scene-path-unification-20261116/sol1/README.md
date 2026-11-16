# Legacy scene 표시 통합

- **VERIFIED**: 기본 묶음 제목은 보기 진입점이며, 탭하면 기존 Modal 안의 SceneGroupControls를 엽니다. 기본 수정·되돌리기 버튼은 검사창 안으로 이동했습니다. readonly/busy 가드를 유지합니다.
- **VERIFIED**: 카드 선택은 기존 qualified assertion/piece ID 편집기로 이동합니다. 기존 GameEssentials의 단일 닫힌 기록 정리와 dispatchScene을 재사용해 dirty answer + scene command 한 PATCH 및 JSON 재열기의 원 ID·다른 실물·receipt 보존을 검사했습니다. GameEssentials 파일 변경은 없습니다.
- **VERIFIED**: 카드 얼굴은 기존 GenericPieceArt/compactFaceForPiece를 사용합니다. 낡은 scene 전용 strong 크기/클램프를 제거했습니다. 구역 번호는 shared layout 패널 순서이며 생성된 관측/raw-area 라벨은 선언된 profile/capture-area 라벨 또는 ‘사진 속 판/사진의 실물’로 표시합니다. literal readout은 바꾸지 않습니다.
- **VERIFIED**: 사진 수준 안내 3종·selector·shared/server·geometry/order·원값·receipt는 수정하지 않았습니다. 원사진/정정/보관 진입 전에 inspection을 닫습니다.

검사: `npx tsx --test tests/scene-path-unification.test.ts tests/compact-identity.test.ts tests/game-recognition-ui.test.ts tests/observation-first-ui.test.ts tests/observed-nesting-ui.test.ts` → **28/28 PASS** (신규 직접 검사 6개 포함). `node node_modules/typescript/bin/tsc --noEmit -p <private>/tsconfig.scope.json` → **exit 0 / 오류 0**. 전체 suite/build와 실제 Chrome 22조건은 감독 소유이며 본인 미실행입니다. 합성 fixture의 callback/저장 검증이며 실사진 품질 검증이 아닙니다.

Private evidence: `/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/sol1/`의 `before/`, `before.json`, `frozen/`, `delta.patch`, `inventory.json`, `focused-tests.log`, `tsconfig.scope.json`, `typecheck.log`.

소유 소스/검사 동결:

| 파일 | SHA256 |
|---|---|
| src/RestorationSceneView.tsx | 3fbc74b85702ed85615846c57313b8aed84159ff479dc8c478ca7f771c745c55 |
| src/restoration-scene.css | 278bc3cf051f6871240bb2c22a47f1cde63880fb5b4459aa987349d8f140c775 |
| tests/scene-path-unification.test.ts | 4753a2f566cc66da95db026a3174cc7599436c0acebf4041a839056a78ddc098 |

Inventory SHA256: `f1d9edc146fc87a7ec9b7f4eba02d2c1b7ea44ff690a95033d903da2966eecb6`. 감독 소유 공통 CSS/기존 테스트 수정은 이 동결과 별도입니다. 새 export/서버 계약 변경은 없습니다.
