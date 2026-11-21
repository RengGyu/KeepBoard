# 보존 자료와 삭제 후보

11월 21일 01시 최초 조사 시 KeepBoard-private 전체 할당량은 66.11 GiB였다. 등록된 분리 작업 트리 63개(26.03 GiB) 중 삭제 후보 10개, 보존 필요 1개, 판단 불가 52개다. 삭제 후보의 경로별 합은 **3.63 GiB**다. 최초 조사 시점까지 삭제 0개였다. 이 표는 파일시스템 조사이며 사용한 사진은 0장이다.

같은 날 재개 전에 사용자가 후보 10개를 정리했다. 감독이 원 목록의 10개 경로를 다시 확인해 모두 부재함을 기록했다. 사용자 보고 12.32 GiB, 재개 당시 실제 가용량 12.06 GiB였다. 재개 후 실행별 가용량은 [7회차 결과](RESULTS.md) 및 `/Users/jeonggyuju/KeepBoard-private/goal-seventh/resume/space.jsonl`에 있다. 아래 용량·개수는 삭제 전 분류다.

후보는 기준 커밋 e562cd9에서 트리 HEAD와 변경 파일의 Git blob을 모두 복원할 수 있고 별도 스테이징·무시 파일이 없는 경로로 한정했다. 공용 node_modules 심볼릭 링크의 목적지 및 수정 파일의 경로·모드는 복구 목록에 있다. 문서가 결과 원본이나 독립 검증 소스로 가리키는 경로는 보존한다. 여러 차례 사용한 단순 경로 목록만으로 삭제 가능 여부를 판정하지 않았다. 모든 용량은 심볼릭 링크 대상을 따라가지 않은 du 할당 블록이다. 부모·자식 행은 중복되며, APFS 공유 블록 때문에 경로별 합은 회수 보장량과 다를 수 있다.

## 분리된 작업 트리

| KeepBoard-private 기준 경로 | HEAD | MiB | 분류 | 근거 경로 |
|---|---|---:|---|---|
| `goal-extension-20261118/fit` | `13a5b9b` | 372.2 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-extension-20261118/fit` |
| `goal-mode-20261118/worktrees/base` | `74ae570` | 371.7 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/base` |
| `goal-mode-20261118/worktrees/p1` | `74ae570` | 371.7 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/p1` |
| `goal-mode-20261118/worktrees/p1-bisect` | `74ae570` | 371.7 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/p1-bisect` |
| `goal-mode-20261118/worktrees/p3` | `74ae570` | 371.7 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/p3` |
| `goal-mode-20261118/worktrees/p7-compact-values` | `076e8f6` | 372.0 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/p7-compact-values` |
| `goal-mode-20261118/worktrees/p7-undeclared-baseline` | `bd1fb9b` | 372.1 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/p7-undeclared-baseline` |
| `goal-mode-20261118/worktrees/spatial-off-fix` | `bd1fb9b` | 372.1 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-mode-20261118/worktrees/spatial-off-fix` |
| `goal-third-20261119/worktrees/contour-before` | `fba8c04` | 372.9 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-third-20261119/worktrees/contour-before` |
| `goal-third-20261119/worktrees/occupancy` | `cdb3028` | 372.7 | 삭제 후보 | 기준 브랜치에서 HEAD·변경 바이트 복원 가능. 복구 목록 `disk/candidates.json#goal-third-20261119/worktrees/occupancy` |
| `goal-extension-20261118/ticket` | `b877e93` | 372.2 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-extension-20261118/ticket` |
| `goal-extension-20261118/worktrees/adopted` | `66161bd` | 454.7 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/adopted` |
| `goal-extension-20261118/worktrees/baseline` | `13a5b9b` | 454.5 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/baseline` |
| `goal-extension-20261118/worktrees/city` | `a561bfc` | 454.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/city` |
| `goal-extension-20261118/worktrees/codenames` | `76bd4ce` | 372.3 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/codenames` |
| `goal-extension-20261118/worktrees/delivery` | `47451b5` | 454.9 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-extension-20261118/worktrees/delivery` |
| `goal-extension-20261118/worktrees/final` | `761461c` | 454.9 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/final` |
| `goal-extension-20261118/worktrees/fit-grid` | `ca25e1c` | 372.2 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/fit-grid` |
| `goal-extension-20261118/worktrees/fit-verified` | `f927905` | 454.6 | 보존 필요 | `docs/goal-extension-20261118/GATES.md:19` → `goal-extension-20261118/worktrees/fit-verified` (독립 게이트 소스) |
| `goal-extension-20261118/worktrees/grid` | `b914779` | 454.6 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/grid` |
| `goal-extension-20261118/worktrees/handoff` | `605d19d` | 455.0 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-extension-20261118/worktrees/handoff` |
| `goal-extension-20261118/worktrees/node-map` | `d3791b5` | 454.7 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/node-map` |
| `goal-extension-20261118/worktrees/release` | `e6f97e3` | 454.9 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-extension-20261118/worktrees/release` |
| `goal-extension-20261118/worktrees/route-compact` | `6d99598` | 454.7 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-extension-20261118/worktrees/route-compact` |
| `goal-extension-20261118/worktrees/routes` | `83d9e01` | 454.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/routes` |
| `goal-extension-20261118/worktrees/shipping` | `f7182ca` | 454.9 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/shipping` |
| `goal-extension-20261118/worktrees/track` | `a61004a` | 454.7 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-extension-20261118/worktrees/track` |
| `goal-fourth-20261119/integration` | `52a8457` | 455.2 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-fourth-20261119/integration` |
| `goal-fourth-20261119/latency-code` | `de9986d` | 455.1 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-fourth-20261119/latency-code` |
| `goal-mode-20261118/worktrees/p2` | `74ae570` | 371.7 | 판단 불가 | 별도 변경의 전체 바이트 복구 미확인. `disk/worktrees.json#goal-mode-20261118/worktrees/p2` |
| `goal-mode-20261118/worktrees/p4` | `74ae570` | 371.7 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/p4` |
| `goal-mode-20261118/worktrees/p4-generator-fix` | `63bcbcd` | 372.1 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/p4-generator-fix` |
| `goal-mode-20261118/worktrees/p6` | `d6522bb` | 452.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/p6` |
| `goal-mode-20261118/worktrees/p6-container-ui` | `24446fa` | 371.9 | 판단 불가 | 별도 변경의 전체 바이트 복구 미확인. `disk/worktrees.json#goal-mode-20261118/worktrees/p6-container-ui` |
| `goal-mode-20261118/worktrees/p6-ui` | `f7c3d7c` | 371.9 | 판단 불가 | 별도 변경의 전체 바이트 복구 미확인. `disk/worktrees.json#goal-mode-20261118/worktrees/p6-ui` |
| `goal-mode-20261118/worktrees/p7` | `74ae570` | 371.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/p7` |
| `goal-mode-20261118/worktrees/p7-fixed-priority` | `3ff5049` | 372.1 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/p7-fixed-priority` |
| `goal-mode-20261118/worktrees/verified-p0` | `56b4450` | 452.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p0` |
| `goal-mode-20261118/worktrees/verified-p0-repaired` | `938558d` | 452.8 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p0-repaired` |
| `goal-mode-20261118/worktrees/verified-p1` | `f9996b1` | 452.8 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p1` |
| `goal-mode-20261118/worktrees/verified-p1-repaired` | `57735dd` | 452.8 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p1-repaired` |
| `goal-mode-20261118/worktrees/verified-p2` | `56ff271` | 452.9 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p2` |
| `goal-mode-20261118/worktrees/verified-p3` | `cd95813` | 452.9 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p3` |
| `goal-mode-20261118/worktrees/verified-p4` | `0e4ef21` | 454.2 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p4` |
| `goal-mode-20261118/worktrees/verified-p6` | `24446fa` | 454.3 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p6` |
| `goal-mode-20261118/worktrees/verified-p6-tests` | `0092e65` | 454.3 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p6-tests` |
| `goal-mode-20261118/worktrees/verified-p7` | `076e8f6` | 454.4 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p7` |
| `goal-mode-20261118/worktrees/verified-p7-final` | `8c71708` | 454.5 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-mode-20261118/worktrees/verified-p7-final` |
| `goal-third-20261119/worktrees/accepted` | `2e47b7a` | 455.3 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/accepted` |
| `goal-third-20261119/worktrees/before` | `cdb3028` | 455.0 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/before` |
| `goal-third-20261119/worktrees/before-final-css` | `d039207` | 373.0 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/before-final-css` |
| `goal-third-20261119/worktrees/contour` | `fba8c04` | 372.9 | 판단 불가 | 별도 변경의 전체 바이트 복구 미확인. `disk/worktrees.json#goal-third-20261119/worktrees/contour` |
| `goal-third-20261119/worktrees/defaults` | `eb40dac` | 455.0 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/defaults` |
| `goal-third-20261119/worktrees/delivery` | `ab8308c` | 455.3 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/delivery` |
| `goal-third-20261119/worktrees/final` | `c797637` | 455.3 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/final` |
| `goal-third-20261119/worktrees/occupancy-product` | `450ab1e` | 372.9 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/occupancy-product` |
| `goal-third-20261119/worktrees/relations` | `c49102a` | 455.2 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/relations` |
| `goal-third-20261119/worktrees/relationships` | `cdb3028` | 372.7 | 판단 불가 | 별도 변경의 전체 바이트 복구 미확인. `disk/worktrees.json#goal-third-20261119/worktrees/relationships` |
| `goal-third-20261119/worktrees/release` | `5f8213e` | 455.4 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/release` |
| `goal-third-20261119/worktrees/shipping` | `ab8308c` | 455.0 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/shipping` |
| `goal-third-20261119/worktrees/stages` | `4822fdd` | 455.2 | 판단 불가 | 추적 밖 자료·생성 파일 포함. `disk/worktrees.json#goal-third-20261119/worktrees/stages` |
| `goal-third-20261119/worktrees/stages-ui` | `e4896d9` | 455.2 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/stages-ui` |
| `goal-third-20261119/worktrees/verified-display` | `6c3439c` | 455.3 | 판단 불가 | 기준 브랜치 밖의 HEAD. `disk/worktrees.json#goal-third-20261119/worktrees/verified-display` |

## 큰 폴더와 라운드 루트

기존 최상위 폴더 전체와 그 아래 512 MiB 이상인 폴더를 실었다. 상위 폴더의 보존 표시는 안에 문서가 참조한 근거가 있다는 뜻이다. 분리 작업 트리는 위 표에 각각 표시했다.

| 경로 | MiB | 분류 | 근거 경로 |
|---|---:|---|---|
| `goal-extension-20261118` | 18,673.3 | 보존 필요 | `docs/goal-extension-20261118/P5-RESULTS.md:25` → `goal-extension-20261118/p5-decision.json` |
| `goal-mode-20261118` | 18,371.1 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p2/build.log` (final-evidence-index.json) |
| `goal-third-20261119` | 11,804.6 | 보존 필요 | `docs/goal-third-20261119/EVIDENCE.md:5` → `goal-third-20261119/gate/summary.json` (evidence-sha256.json) |
| `goal-sixth` | 8,748.9 | 보존 필요 | `docs/goal-sixth/REPLAY.md:72` → `goal-sixth/replay/run.py` |
| `goal-fifth` | 3,671.8 | 보존 필요 | `docs/goal-fifth/EVIDENCE.md:10` → `goal-fifth/phone/build.log` |
| `goal-fourth-20261119` | 3,030.1 | 보존 필요 | `docs/goal-fourth-20261119/EVIDENCE.md:10` → `goal-fourth-20261119/grade/manifest.json` |
| `screen-polish-20261117` | 903.0 | 보존 필요 | `docs/screen-polish-20261117/EVIDENCE.md:19` → `screen-polish-20261117/cleanup.json` |
| `general-usefulness-20261117` | 607.9 | 보존 필요 | `docs/general-usefulness-20261117/EVIDENCE.md:39` → `general-usefulness-20261117/measure.mjs` |
| `enum-medium-trial-20261118` | 551.1 | 보존 필요 | `docs/enum-medium-trial-20261118/CHECKS.md:11` → `enum-medium-trial-20261118/build.log` |
| `new-games-trial-20261117` | 516.0 | 보존 필요 | `docs/new-games-trial-20261117/EVIDENCE.md:32` → `new-games-trial-20261117/build.log` |
| `undeclared-recovery-20261117` | 128.9 | 보존 필요 | `docs/undeclared-recovery-20261117/EVIDENCE.md:22` → `undeclared-recovery-20261117/build.log` |
| `observable-address-holdout-20261115` | 118.7 | 보존 필요 | `docs/observable-address-holdout-20261115/RESULTS.md:34` → `observable-address-holdout-20261115/RESULTS.md` |
| `format-invalid-holdout-20261116` | 112.7 | 보존 필요 | `docs/format-invalid-holdout-20261116/RESULTS.md:49` → `format-invalid-holdout-20261116/sample30/review.json` |
| `observation-first-card-lanes-20261115` | 97.0 | 보존 필요 | `docs/observation-first-card-lanes-20261115/RESULTS.md:5` → `observation-first-card-lanes-20261115/index.html` |
| `identity-declarations-20261117` | 91.9 | 보존 필요 | `docs/identity-declarations-20261117/EVIDENCE.md:9` → `identity-declarations-20261117/build.log` |
| `compact-face-generalization-20261116` | 72.9 | 보존 필요 | `docs/compact-face-generalization-20261116/EVIDENCE.md:14` → `compact-face-generalization-20261116/build.log` |
| `compact-ui-regression-20261117` | 60.4 | 보존 필요 | `docs/compact-ui-regression-20261117/EVIDENCE.md:77` → `compact-ui-regression-20261117/build.log` |
| `reference-nesting-regrade-20261116` | 60.1 | 보존 필요 | `docs/reference-nesting-regrade-20261116/RESULTS.md:3` → `reference-nesting-regrade-20261116/index.html` |
| `scene-path-unification-20261116` | 50.7 | 보존 필요 | `docs/scene-path-unification-20261116/EVIDENCE.md:24` → `scene-path-unification-20261116/protected.json` |
| `schema-reread-unknowns-20261116` | 9.0 | 보존 필요 | `docs/schema-reread-unknowns-20261116/RESULTS.md:7` → `schema-reread-unknowns-20261116/live-smoke/schema-machi.decoded.json` (문서의 재채점·실호출 근거) |
| `minimal-interaction-ui-20261116` | 7.8 | 보존 필요 | `docs/minimal-interaction-ui-20261116/RESULTS.md:46` → `minimal-interaction-ui-20261116/after/six-nimmt-390.jpg` |
| `compact-cards-quiet-screen-20261116` | 6.8 | 보존 필요 | `docs/compact-cards-quiet-screen-20261116/RESULTS.md:11` → `compact-cards-quiet-screen-20261116/after/six-nimmt-390.jpg` |
| `input-geometry-order-20261116` | 6.3 | 보존 필요 | `docs/input-geometry-order-20261116/RESULTS.md:13` → `input-geometry-order-20261116/new-grade/assessment.json` (문서의 재채점·실호출 근거) |
| `geometry-axis-line-direction-20261116` | 0.4 | 보존 필요 | `docs/geometry-axis-line-direction-20261116/RESULTS.md:23` → `geometry-axis-line-direction-20261116/chrome/six-nimmt-four-lines.jpg` |
| `goal-fifth-20261119` | 0.1 | 판단 불가 | 실재하는 근거 파일과 연결되는 직접 문서 경로 미확인. `disk/tree-kib.tsv#goal-fifth-20261119` |
| `goal-mode-20261118/worktrees` | 10,647.8 | 판단 불가 | 하위 작업 트리별 판정이 다름. `disk/tree-kib.tsv#goal-mode-20261118/worktrees` |
| `goal-extension-20261118/gate` | 7,576.4 | 보존 필요 | `docs/goal-extension-20261118/SAVE-READINESS.md:29` → `goal-extension-20261118/gate/handoff/save-120/results.json` |
| `goal-third-20261119/worktrees` | 7,244.4 | 판단 불가 | 하위 작업 트리별 판정이 다름. `disk/tree-kib.tsv#goal-third-20261119/worktrees` |
| `goal-extension-20261118/worktrees` | 7,111.4 | 보존 필요 | `docs/goal-extension-20261118/GATES.md:19` → `goal-extension-20261118/worktrees/fit-verified` (독립 게이트 소스) |
| `goal-sixth/screens` | 3,801.5 | 보존 필요 | `docs/goal-sixth/LOG.md:21` → `goal-sixth/screens/extra-name-seal.json` |
| `goal-sixth/supervisor` | 3,408.4 | 보존 필요 | `docs/goal-sixth/GATES.md:16` → `goal-sixth/supervisor/manual-ui.tap` |
| `goal-fifth/screens` | 2,485.2 | 보존 필요 | `docs/goal-fifth/EVIDENCE.md:20` → `goal-fifth/screens/delivery-manifest.json` |
| `goal-extension-20261118/fresh-ui` | 2,189.4 | 보존 필요 | `docs/goal-extension-20261118/BOARD-FIT.md:26` → `goal-extension-20261118/fresh-ui/supervisor-habitat-six/SHA256SUMS.txt` |
| `goal-third-20261119/gate` | 1,755.8 | 보존 필요 | `docs/goal-third-20261119/EVIDENCE.md:5` → `goal-third-20261119/gate/summary.json` (evidence-sha256.json) |
| `goal-mode-20261118/p3-evidence` | 1,310.1 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p3-evidence/verification-final.json` (final-evidence-index.json) |
| `goal-fourth-20261119/gates` | 1,164.3 | 보존 필요 | `docs/goal-fourth-20261119/EVIDENCE.md:13` → `goal-fourth-20261119/gates/stages/save-120/verified.json` |
| `goal-sixth/gates` | 1,132.3 | 보존 필요 | `docs/goal-sixth/GATES.md:13` → `goal-sixth/gates/angles/npm-test.log` |
| `goal-mode-20261118/p0` | 1,089.8 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p0/grade.json` (final-evidence-index.json) |
| `goal-fifth/gates` | 1,006.1 | 보존 필요 | `docs/goal-fifth/EVIDENCE.md:29` → `goal-fifth/gates/npm-test-01.log` |
| `goal-third-20261119/occupancy-ui` | 831.4 | 보존 필요 | `docs/goal-third-20261119/EVIDENCE.md:5` → `goal-third-20261119/occupancy-ui/results-02/REPORT.md` (evidence-sha256.json) |
| `goal-mode-20261118/p1` | 747.5 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p1/npm-test.log` (final-evidence-index.json) |
| `goal-mode-20261118/p4` | 617.9 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p4/build.log` (final-evidence-index.json) |
| `goal-mode-20261118/p6` | 615.6 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p6/build.log` (final-evidence-index.json) |
| `goal-mode-20261118/p7-final` | 590.4 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p7-final/build.log` (final-evidence-index.json) |
| `goal-mode-20261118/p3` | 585.5 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p3/build.log` (final-evidence-index.json) |
| `goal-mode-20261118/p2` | 585.4 | 보존 필요 | `docs/goal-mode-20261118/GATES.md:19` → `goal-mode-20261118/p2/build.log` (final-evidence-index.json) |

private 원자료 루트는 `/Users/jeonggyuju/KeepBoard-private/goal-seventh/disk`다. 분류 원장과 복구 가능한 바이트를 찾는 데 쓴 입력의 SHA-256은 아래와 같다.

| 원자료 | SHA-256 |
|---|---|
| `classification.json` | `a35b88bd60a436ffc89cc58dc7ae68e32fcf9aa6f63d7599016340ef7bb19442` |
| `tree-kib.tsv` | `a8b19df3e1fad7ddfc3f7612c25fb4a20c3f8d52a33702626d876f17bab390a0` |
| `worktrees.json` | `7bc2860a2fb1c1649394fe14716a28f70021fd459aac69ea257d90d766106b20` |
| `candidates.json` | `25336d597654368522e23b907538071467eb0aca66cbc64dd40d3b27c9c00b6e` |

## 대량 측정 후 정리

KeepBoard 원본 경로가 확인되는 tsx 임시 변환 파일 37,119개의 SHA와 바이트 수를 먼저 기록한 뒤 삭제했다(4,437,850,047바이트). 실측 가용 공간은 10.972→14.982 GiB였다. 압축 원장 SHA-256은 `1776eb02952178e7b2dda88707350d1488c8c2619b97415034d94b2cc2ac4318`, 저장 위치는 private `resume/cleanup/tsx-transform-1795228989256373000.jsonl.gz`다. 이 밖에 격리 테스트가 만든 중복 임시 저장소와 미사용 사본은 `resume/cleanup/`에 SHA를 기록했고 판정에 쓴 화면·원응답·사진은 보존했다. 대량 작업별 직전·직후 실제 가용 바이트는 `resume/space.jsonl`, `p1/disk.jsonl`, `paid-harness/disk.jsonl`에 기록했다.
