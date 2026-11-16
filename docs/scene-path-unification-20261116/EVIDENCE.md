# 재현·근거

최종 전수 gate 상태는 [결과 상단](RESULTS.md)을 따른다. 개발 중 집중 PASS를 전수 PASS로 합산하지 않는다.

Private root: `/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116`.

## 근거 목록

| 파일 | 직접 확인 범위 | SHA256 |
|---|---|---|
| [review-inputs.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/review-inputs.json) | 고정 11개 원 응답 경로 | `8416c07041e7e6faa2c8512e521380a0f2ea39906fc3e1f67f4d87cc546527a9` |
| [before/metrics.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/metrics.json) | 변경 전 22조건 DOM 계측 | `ade20b5cc69235eeaedab1f20a08a9bc71f3a09e5e222f91fe1de7f5eeeec540` |
| [after/metrics.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/metrics.json) | 변경 후 22조건 DOM 계측 | `8cd81bcce004e4d118c9dc40a12736e3c74a379b14d6f92b212136ccaa8d3e1f` |
| [audit/final.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/audit/final.json) | 현재 제품의 1684합성 전체 결과 | `4a07aa974f90919099f64a5f4b81a49672cdb91e3093d8e65048e147e3c218e7` |
| [audit-comparison.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/audit-comparison.json) | 이전 승인 결과와 모든 행 exact 동일 | `0faba62ec5587e2eca069c7623a8d67d401c67b62873c8375aca36a93a98a697` |
| [fixed-after.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/fixed-after.json) | 기존 고정 칸/값/기반/native 재생 | `631331ac2679efd0f3b0e21d6632489c6bcad7facfc355412123d0b2bd09349a` |
| [saved-displays.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/saved-displays.json) | Machi40/Six4줄/Cock21 원 ID 표시 | `4b101f206f16d89b7612703147d9e371e697c653f06cad63d2bf6495e94375c2` |
| [originals-verified.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/originals-verified.json) | 원래 11개 assertion/receipt 보존 | `ae24423993daa9dd329e970b6ad7f5c8d3eb1d7cdc9f66ca8fbf2fad32c29602` |
| [sol1/inventory.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/sol1/inventory.json) | worker scene 소스3 동결 | `f1d9edc146fc87a7ec9b7f4eba02d2c1b7ea44ff690a95033d903da2966eecb6` |
| [gate-repair/inventory.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/gate-repair/inventory.json) | worker 테스트5+생성기 provenance 동결 | `f336889cca096cfc274444131b6b06a21eb84772a12e3b88f91243fc2444b9dc` |

`corrections/*-result.json` 22개에는 실제 저장 후 GET의 변경 실물·다른 실물 수·원 ID 집합·evidence·receipt 해시·snapshot 추가 결과가 있다. 복제 시험 세션에서 UI 저장 완료를 기다린 뒤 새로고침했다. 원 응답을 제품 UI에서 수정하지 않았다.

`protected.json`의 입력/판정/프로필 등 335개 pin 중 334개가 그대로이며, 허용된 공통 이름/숫자 CSS 1개만 달라졌다. 별도 worker 동결 SHA 9개도 현재 파일과 일치한다. server/shared/profile/catalog 제품 파일은 변경하지 않았다. 생성기는 정확한 기존 source revision만 승인했고 원 계약/index/정의 바이트는 그대로다.

최종 화면/정정/보호 입력 집계: [ui-verification.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/ui-verification.json) · SHA256 `261c7d1686da3f68a372d8d61c494124b865b08bd50014413f375ba7c13bdebe`. 후속 worker 3테스트 동결 SHA: `46c6a3e2053ea1c766622a2c33c4aca71ebcb5836254cfa8be4a7f6c9678ccce`. 원래 12실패의 범위와 유지한 단언은 [후속 UI 인계](gate-repair-second.md), [표시 단언](gate-repair-root.md)에 있다.

## 화면 파일

기본 viewport의 전후 44장과 가로 판 스크롤 보조 11장이다. 보조 캡처는 변경 후 실제 판을 확인하기 위한 것이며 원 전후 계측/캡처를 대체하지 않는다. `after/group-inspection-390x844.jpg`는 원 8회원 묶음의 기존 정정창을 확인한 별도 캡처다. `after/interim/`는 CSS 마감 전 중간 그림이므로 결과 근거로 사용하지 않는다.

| 게임 | P 전 / 후 | L 전 / 후 | L 판 보조 |
|---|---|---|---|
| 루미큐브 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/rummikub-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/rummikub-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/rummikub-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/rummikub-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/rummikub-844x390-board.jpg) |
| 사그라다 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/sagrada-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/sagrada-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/sagrada-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/sagrada-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/sagrada-844x390-board.jpg) |
| 하나비 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/hanabi-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/hanabi-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/hanabi-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/hanabi-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/hanabi-844x390-board.jpg) |
| 아줄 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/azul-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/azul-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/azul-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/azul-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/azul-844x390-board.jpg) |
| 카르카손 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/carcassonne-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/carcassonne-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/carcassonne-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/carcassonne-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/carcassonne-844x390-board.jpg) |
| 도미니언 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/dominion-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/dominion-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/dominion-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/dominion-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/dominion-844x390-board.jpg) |
| 7원더스 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/seven-wonders-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/seven-wonders-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/seven-wonders-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/seven-wonders-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/seven-wonders-844x390-board.jpg) |
| 로스트 시티 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/lost-cities-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/lost-cities-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/lost-cities-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/lost-cities-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/lost-cities-844x390-board.jpg) |
| 젝스님트 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/six-nimmt-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/six-nimmt-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/six-nimmt-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/six-nimmt-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/six-nimmt-844x390-board.jpg) |
| 바퀴벌레 포커 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/cockroach-poker-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/cockroach-poker-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/cockroach-poker-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/cockroach-poker-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/cockroach-poker-844x390-board.jpg) |
| 마치코로 | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/machi-koro-390x844.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/machi-koro-390x844.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/before/machi-koro-844x390.jpg) / [후](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/machi-koro-844x390.jpg) | [판](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/after/machi-koro-844x390-board.jpg) |

## 재현 명령

격리된 저장 응답 서버(새 합성 Store, provider 비활성, 실제 운영 데이터/키 사용 없음):

```sh
npx tsx docs/minimal-interaction-ui-20261116/supervisor/serve-review.mts --inputs /Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/review-inputs.json --out /Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/replay --port 58183
```

기존 합성 계획의 같은 1684입력으로 새 label에 실행한다. 기존 before/after 파일을 덮어쓰지 않는다.

```sh
npx tsx tools/compact-face-audit.ts run /Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/audit replay
```

최종 전체 검사:

```sh
npm test
```

```sh
npm run build
```

빌드는 타입검사와 Vite 빌드를 포함하며 기존 500kB chunk 경고만 남는다. 최초 실패 11건의 미완료 진단 로그는 `full-tests-diagnostic.log/json`으로 보존했다. 첫 완료 전수 1751/1763·12FAIL은 `full-tests-failed.log`/`full-tests-failed-exit.json`에 별도 보존한다. 후속 최종 전수 로그는 `full-tests-final.log`, 종료 코드는 `full-tests-final-exit.json`이다. 최종 artifact SHA와 소스 동결은 `verification.json`에 기록한다.

새사진·실폰·운영 배포·인식 정확도 개선은 이번 증거로 주장하지 않는다.

최종 [verification.json](/Users/jeonggyuju/KeepBoard-private/scene-path-unification-20261116/verification.json) SHA256: `2d1d223bc65ba3d01cf809cff6c76b9148646a65a919bb6936690f0ec751b0e0`. 전수 1,763/1,763·실패/취소/skip0, build exit0, 전수 실행 전후 소스/테스트19파일 SHA 불변을 직접 확인했다.
