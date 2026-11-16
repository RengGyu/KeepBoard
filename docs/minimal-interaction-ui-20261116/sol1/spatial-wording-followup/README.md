# B3/B5 정정창 문구 후속 동결

VERIFIED: `SpatialPieceDetails.tsx`의 관측 문구를 사진/위치 기록으로, 미상 위치·판·점유·방향·반사를 대상명+미확인으로 변경했습니다. 미확인 방향에는 각도 기호를 붙이지 않습니다. 선택지의 실제 value와 onChange는 유지합니다.

`QuickPick.tsx`의 Stepper output만 `label 미확인`으로 변경했습니다. 0과 기존 null/증감 이벤트는 그대로입니다. ChipPick 및 다른 화면은 변경하지 않았습니다.

검증: `npx tsx --test tests/spatial-reading-ui.test.ts tests/quick-correction.test.ts` **9/9 PASS**, 범위 tsc **exit0**. 기존 실제 선택·각도0·칸 정정·저장/재열기에 문구/미상 반례를 추가했습니다. 원값/원 placement 불변과 null/false/0 경계를 유지합니다. 첫 npx는 sandbox IPC 제한으로 차단됐고 승인된 동일 명령 재실행이 통과했습니다. 로그와 정확한 명령은 validation.json에 있습니다.

이번 후속은 src2개+기존test2개이며 before/와 delta.patch에 보존했습니다. 이전21파일은 SHA 불변입니다. 전체 누적25파일은 ../source-freeze-final.json, 이번4파일은 source-freeze.json에 고정했습니다.

후속 inventory SHA256: `6b753f75062d62e6988c7d568ee05c2928e63fa3ab38602898aa8506a49b2e23`

누적 inventory SHA256: `74c738c6ffb630a9bf5962f9e9973af3a0d0d7ba0974d91c6aab8aada1cef67e`

- `src/SpatialPieceDetails.tsx` SHA256 `a4e66e6892566a62d2cc98ab93239078486d96ea0a02fe7b3eb1eeef7eaac627`
- `tests/spatial-reading-ui.test.ts` SHA256 `6aa139a4344a3f6558537d1c6101a3a2f115c79ad391d4f5fda518b426e32076`
- `src/QuickPick.tsx` SHA256 `1b32cf68e1b91339f40c45fe208bb5311fd009e7fa4f2b66befde1db84ddfe8b`
- `tests/quick-correction.test.ts` SHA256 `df70808236f89fc9d904f64c422f9040605d1d45ef6ae40aa0a13d77276ed932`

최종 Chrome과 새 build는 감독 소유이며 이 작업자는 미실행입니다. 유료 호출/전체 suite/build/commit/deploy0. 소유권 반환합니다.
