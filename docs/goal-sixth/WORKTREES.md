# 분리된 Git 작업 트리 용량

기준 커밋 49bce6f에서 KeepBoard-private 아래 Git에 등록된 분리 작업 트리는 63개였다. 각 경로의 `du -sk` 합은 **26.03 GiB**였다. 심볼릭 링크 대상은 따라가지 않았다. APFS에서 공유하는 블록 때문에 합계와 실제 회수 가능한 용량은 다를 수 있다. 조회만 수행했다.

| KeepBoard-private 아래 경로 | HEAD | 크기 (MiB) |
|---|---|---:|
| `goal-extension-20261118/fit` | `13a5b9b` | 372.2 |
| `goal-extension-20261118/ticket` | `b877e93` | 372.2 |
| `goal-extension-20261118/worktrees/adopted` | `66161bd` | 454.7 |
| `goal-extension-20261118/worktrees/baseline` | `13a5b9b` | 454.5 |
| `goal-extension-20261118/worktrees/city` | `a561bfc` | 454.8 |
| `goal-extension-20261118/worktrees/codenames` | `76bd4ce` | 372.3 |
| `goal-extension-20261118/worktrees/delivery` | `47451b5` | 454.9 |
| `goal-extension-20261118/worktrees/final` | `761461c` | 454.9 |
| `goal-extension-20261118/worktrees/fit-grid` | `ca25e1c` | 372.2 |
| `goal-extension-20261118/worktrees/fit-verified` | `f927905` | 454.6 |
| `goal-extension-20261118/worktrees/grid` | `b914779` | 454.6 |
| `goal-extension-20261118/worktrees/handoff` | `605d19d` | 455.0 |
| `goal-extension-20261118/worktrees/node-map` | `d3791b5` | 454.7 |
| `goal-extension-20261118/worktrees/release` | `e6f97e3` | 454.9 |
| `goal-extension-20261118/worktrees/route-compact` | `6d99598` | 454.7 |
| `goal-extension-20261118/worktrees/routes` | `83d9e01` | 454.8 |
| `goal-extension-20261118/worktrees/shipping` | `f7182ca` | 454.9 |
| `goal-extension-20261118/worktrees/track` | `a61004a` | 454.7 |
| `goal-fourth-20261119/integration` | `52a8457` | 455.2 |
| `goal-fourth-20261119/latency-code` | `de9986d` | 455.1 |
| `goal-mode-20261118/worktrees/base` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p1` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p1-bisect` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p2` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p3` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p4` | `74ae570` | 371.7 |
| `goal-mode-20261118/worktrees/p4-generator-fix` | `63bcbcd` | 372.1 |
| `goal-mode-20261118/worktrees/p6` | `d6522bb` | 452.8 |
| `goal-mode-20261118/worktrees/p6-container-ui` | `24446fa` | 371.9 |
| `goal-mode-20261118/worktrees/p6-ui` | `f7c3d7c` | 371.9 |
| `goal-mode-20261118/worktrees/p7` | `74ae570` | 371.8 |
| `goal-mode-20261118/worktrees/p7-compact-values` | `076e8f6` | 372.0 |
| `goal-mode-20261118/worktrees/p7-fixed-priority` | `3ff5049` | 372.1 |
| `goal-mode-20261118/worktrees/p7-undeclared-baseline` | `bd1fb9b` | 372.1 |
| `goal-mode-20261118/worktrees/spatial-off-fix` | `bd1fb9b` | 372.1 |
| `goal-mode-20261118/worktrees/verified-p0` | `56b4450` | 452.8 |
| `goal-mode-20261118/worktrees/verified-p0-repaired` | `938558d` | 452.8 |
| `goal-mode-20261118/worktrees/verified-p1` | `f9996b1` | 452.8 |
| `goal-mode-20261118/worktrees/verified-p1-repaired` | `57735dd` | 452.8 |
| `goal-mode-20261118/worktrees/verified-p2` | `56ff271` | 452.9 |
| `goal-mode-20261118/worktrees/verified-p3` | `cd95813` | 452.9 |
| `goal-mode-20261118/worktrees/verified-p4` | `0e4ef21` | 454.2 |
| `goal-mode-20261118/worktrees/verified-p6` | `24446fa` | 454.3 |
| `goal-mode-20261118/worktrees/verified-p6-tests` | `0092e65` | 454.3 |
| `goal-mode-20261118/worktrees/verified-p7` | `076e8f6` | 454.4 |
| `goal-mode-20261118/worktrees/verified-p7-final` | `8c71708` | 454.5 |
| `goal-third-20261119/worktrees/accepted` | `2e47b7a` | 455.3 |
| `goal-third-20261119/worktrees/before` | `cdb3028` | 455.0 |
| `goal-third-20261119/worktrees/before-final-css` | `d039207` | 373.0 |
| `goal-third-20261119/worktrees/contour` | `fba8c04` | 372.9 |
| `goal-third-20261119/worktrees/contour-before` | `fba8c04` | 372.9 |
| `goal-third-20261119/worktrees/defaults` | `eb40dac` | 455.0 |
| `goal-third-20261119/worktrees/delivery` | `ab8308c` | 455.3 |
| `goal-third-20261119/worktrees/final` | `c797637` | 455.3 |
| `goal-third-20261119/worktrees/occupancy` | `cdb3028` | 372.7 |
| `goal-third-20261119/worktrees/occupancy-product` | `450ab1e` | 372.9 |
| `goal-third-20261119/worktrees/relations` | `c49102a` | 455.2 |
| `goal-third-20261119/worktrees/relationships` | `cdb3028` | 372.7 |
| `goal-third-20261119/worktrees/release` | `5f8213e` | 455.4 |
| `goal-third-20261119/worktrees/shipping` | `ab8308c` | 455.0 |
| `goal-third-20261119/worktrees/stages` | `4822fdd` | 455.2 |
| `goal-third-20261119/worktrees/stages-ui` | `e4896d9` | 455.2 |
| `goal-third-20261119/worktrees/verified-display` | `6c3439c` | 455.3 |

측정 원장 `/Users/jeonggyuju/KeepBoard-private/goal-sixth/supervisor/worktrees.json`, SHA-256 `2c063369fed9da620680b61fe4655d4f30267ff8e00fb40a29805916dc9ac2c6`.
