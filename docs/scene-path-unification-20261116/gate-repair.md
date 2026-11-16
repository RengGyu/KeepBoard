# 전체 suite의 기존 drift 보정 인계

**VERIFIED: 지정 5개 테스트 36/36 PASS, exit 0.** 런타임/UI/shared/server/판정/원자료 수정은 없습니다. 감독 승인으로 생성기의 정확 SHA provenance slice만 함께 변경했습니다.

| 실패 지점 | 원인·최소 수정 | 유지한 검사 |
|---|---|---|
| asset-semantics | 11/15 역사 hand8 보고서의 handSHA를 이후 개정된 현재 source와 혼동. 보고서 전체 SHA `53cc21f603238b953726827757789f7659c62dddf73f4b4080dfc3daed97e65b`를 고정하고 현재 source는 현재 generated region의 정확 source pin과 대조 | handFields 잔여 분류, 120 exact pack/source/template·legacy hash, 원 보고서 bytes 불변 |
| linear-scene-contract | 과거 8종 한정 기대가 승인된 catalog120 일반화 이전 기준. 불변 before SHA `d445b97bf916cb4ea943e555a7bdb72b6a69dbd426ceb832f482555d763c0ff0`와 before/after120·exact catalog ID 전부 대조 | pack/version/source/edition tuple, 구 snapshot/수동값 불변·현재 profile 선택 |
| photo-capture-ui | generic drawing 촬영 도구가 기존 GameEssentials.organization으로 이동 | 실제 선택·카메라 callback, 업로드2/판독0→기존 저장1회→기존 job1회·area/원 evidence IDs 유지 |
| readable-board-ui | 새로운 자동 photo-chain이 기존 유효 run fixture를 이미 묶어 photo fallback이 비었음. 수동 source의 순수 photo-row fixture를 명시하고 자동 경로도 별도 ID 단일 표시 검증. BoardWorkbench의 추가 useState에 기존 hook mock 보완 | 원 타일 callback/두 자리 아트, 자동·수동 각각 회원 단일표시, 원scene.groups0·raw불변, exact pan 좌표·모르는 영역 무동작 |
| photo-definitions | shared/rummikub.ts 전체파일 pin이 native rule/interaction 후속을 수용하지 않음. 아래 승인된 정확 한 쌍만 추가 | 원 contract/index/역사 bytes·4색 도메인, 120 전체 정의/index byte동일, 임의변조 거절 |

생성기 추가는 `APPROVED_RUMMIKUB_RULE_REVISION`: 원 pin `066993cf575d74a037a29715e3d5615d232266c5121a016af76964413c9f1399` → 승인 현재 `4a94876ae613a2cdd95c8dd76abcc5d0602ce43fa8822678a0ee46619847936b`. 생성기는 이 모듈에서 `RUMMIKUB_COLORS`만 사용하며 `red/blue/black/orange`를 직접 검사합니다. manifest에는 기존 방식의 approvedContractSHA256/revisionReason을 기록합니다. contract/index/generated 파일은 쓰지 않았습니다. 현재 파일에 주석을 더한 입력도 guard가 거부하는 직접 회귀를 기존 변조 loop에 추가했습니다.

명령:

`npx tsx --test tests/asset-semantics.test.ts tests/linear-scene-contract.test.ts tests/photo-capture-ui.test.ts tests/photo-definitions.test.ts tests/readable-board-ui.test.ts`

Private 근거: `/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/gate-repair/` 안 `before/`, `before.json`, `frozen/`, `delta.patch`, `focused-tests.log`, `checks.json`, `inventory.json`. 전체 suite·typecheck/build는 이번 worker가 재실행하지 않았으며 감독 최종 gate에 남깁니다. 실제 Chrome/새 판독 품질을 증명하는 테스트가 아닙니다.

동결 inventory SHA256: `f336889cca096cfc274444131b6b06a21eb84772a12e3b88f91243fc2444b9dc`.
생성기 SHA256: `a8e4b7e8d78ac7a0e94d367a2207306e18b70380c978c23d26b9067faa33dc7e`. 개별 테스트 SHA는 private inventory에 있습니다. 이전 UI 동결은 그대로이며 이번 6파일 소유권을 반환합니다.
