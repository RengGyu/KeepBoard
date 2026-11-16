# 최종 근거·재현

**전체 게이트: {"command": "npm test", "exitCode": 0, "durationSeconds": 792.5}**

첫 완료 전수는1771 PASS·4 FAIL·1 skip이었다. 네 실패의 helper 보수와 재전수 결과를 구분해 기록한다.
현재 결과는 [RESULTS](RESULTS.md), 측정 정의는 [MEASUREMENT](MEASUREMENT.md). 로그·원본·캡처·소스 사본은 아래 owner-private 폴더에 보존하며 Git에 넣지 않는다.

`/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117`

## 입력과 기준

- 기준 커밋 `61a341174d958d82df4ebe4f9cab44b08e960f15`. 11개 원저장본은 `review-inputs.json`, 보호334파일은 `protected.json`에 SHA로 고정했다. 원11 세션의 assertions/evidence/snapshots도 격리 서버 GET으로 재대조했다. 실제 `.keepboard/`와 키는 읽거나 출력하지 않았다.
- 제품 수정 전22캡처·원시 측정·합성 계획을 `baseline.json`27개 핀으로 동결했다. 로딩 중 처음 캡처는 `before/invalid-loading-attempt/`에 분리하고 비교에서 제외했다. 최종은 같은 원저장본22캡처를 다시 실행했다.
- 초기 metrics v1.1 source SHA는 `28c8e902f0f8b98b6b9eed12e66cfe3a1a1c61fd3b9493d0b8c3bfe76c5f940c`, immutable 사본은 `astra/compact-ui-metrics.v1.1.mjs`다. baseline의 원 tool path 핀은 이 보존 사본과 대조한다. 현재 tool이 옛 hash와 같다고 주장하지 않는다.
- v1.2: 종류 필드 literal 값을 추가하고 칩을 빈 면에서 제외했다. `derive-baseline-v12.mjs`는 기준의 이름/qualified ID와 `original-session-views.json`의 불변 readout 값으로 종류 제목을 다시 계산한다. 보정 후 Machi P/L4가 잡힌다. 기존 단어·상태·geometry는 변경하지 않았다.
- v1.3: 새 `.restoration-template-piles`를 판 컨테이너 selector에 추가했다. 이전 화면에는 이 selector가 없으므로 before geometry는 v1.2와 동일하다. before/metrics-v13.json과 after/metrics.json이 최종 동일 정의 비교다.
- 합성은 동일117계약421종류1684사례, caseSHA `8715632a6289d9511a0a91d6a59a0558f58fcc47051dce39ee77b63b4e7bdfd2`. 원 audit plan/cases는 바꾸지 않고 표시 selector/집계만 갱신했다. 이름 미상 fixture의 과거 alias를 유지해 사례 입력도 동일하다.

## 실행과 권한

기존 [무료 실제 제품 검수 서버](../minimal-interaction-ui-20261116/supervisor/serve-review.mts)를 재사용했다. port58185, 임시 Store, provider 비활성·키 제거·외부 fetch 차단이다. manifest의 providerAttempts/externalFetchAttempts=0은 시작 시점 값이며 동적 사용량 계측으로 과장하지 않는다. 이번 작업에서 유료 판독 요청은 실행하지 않았다. 원본은 읽기 전용이고 trialSessionId 복제본에서만 DOM의 기존 editor/save 버튼을 눌렀다. 검수 완료 후 root 소유 서버58185와 Chrome2/3만 종료했으며 별도 전체 테스트와 무관한 page1은 유지했다.

```sh
node --import tsx docs/minimal-interaction-ui-20261116/supervisor/serve-review.mts --port 58185 --inputs /Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/review-inputs.json --out /Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before
```

이 명령은 새로운 임시 Store를 만든다. 정확한 이번 sessionId와 결과는 before/final-serve-manifest.json 및 corrections/*-result.json에 남는다. Chrome evaluate에서는 `measureCompactUI.toString()`을 독립 async 함수로 실행했다. 각 이름 토큰의 실제 Range rects, 줄 클러스터, kind 원값 출처와 상태 문구 위치를 원시 JSON에서 재검사할 수 있다.

```sh
npm test
```

```sh
npm run build
```

```sh
node --import tsx --test tests/compact-face-audit.test.ts tests/photo-definitions.test.ts tests/compact-name.test.ts tests/compact-ui-metrics.test.ts
```

Node의 real-Chrome 전용 테스트는 CDP endpoint가 없으면 명시적으로 skip한다. 감독은 같은 exported fixture를 전용 Chrome scratch page에서 실행했다: 이름12/12, 측정 v1.3 18/18. 합성 의도적 끊김이 있는 측정 fixture의 wordSplit6은 감지기 정상 증거이며 제품22조건 wordSplit0과 구분한다.

## 소유권·검증 이력

사용자 명시 Astra 의뢰에 따라 기존 Astra runtime gpt-6-astra/high·Normal과 두 기존 Sol runtime gpt-6.1-sol/high·Normal을 전달 전에 확인했다. 각 세션에는 WORKER_RUNTIME_RULES와 범위 카드만 전달했다. 기준 측정 전에는 읽기/계획만, 새 측정 도구만 사전 허용했으며 BASELINE COMPLETE 뒤 제품 쓰기를 시작했다. [Astra](astra.md), [Sol1](sol1.md), [Sol2](sol2.md)와 각 task 카드가 경계/직접 로그를 기록한다. [Paseo skill](/Users/jeonggyuju/.agents/skills/paseo/SKILL.md)로 기존 세션을 재사용했다. root가 실제 화면·무료 재생·원본 보존·전체 게이트·generator/audit·최종 문서/커밋을 맡았다.

첫 전체 실행은 Chrome에서 기본 Cockroach templateDisplays의 누락을 발견하여 의도적으로 중단했다(exit130). `full-tests-interrupted*`와 `after/interim-before-pile-fix/`는 중간 근거이며 최종 결과로 사용하지 않는다. Sol2의 지정3파일 후속 뒤 build를 다시 실행했고 전체 npm test도 처음부터 다시 실행했다. 느린 대형 snapshot 검사는 그대로 유지했다. 첫 완료 전수1776개 중1771 PASS·4 FAIL·1 skip은 scene-visible-stack 검사 helper의 새 공통 칩 미탐색이었다. root는 실제 칩 펼침과 원 ID 선택을 검사하도록 테스트1파일만 보수하고 관련26/26을 확인했다. 제품 변경은 없으며 최종 전체를 다시 실행했다. 최종 전체 검사 중 제품/테스트/tool29핀을 유지했다.

유료0·판정 shared/server/profile/catalog 변경0·원본334 SHA 불변·기존7미추적 파일 보존. 추가 사진 인식/물리 칸 정답/실폰 Safari·운영 성능/배포는 검증하지 않았다.

## 안정 산출물 SHA256

| 파일(private 상대 경로) | SHA256 |
|---|---|
| [full-tests-failed-first.log](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-tests-failed-first.log) | `059d2744a63beb9743d3ca5c91ff33f79460cfc91fe77e30bc2adb32050fb7df` |
| [full-tests-failed-first-exit.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-tests-failed-first-exit.json) | `cc9ce9952f7296a79d7227aa20db15393caba2a8f4878ee1ef2a773eb4a0e3b7` |
| [full-test-source-failed-first.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-test-source-failed-first.json) | `f171e3d3b8cd7133f127ea1fb8ec624378b7095f656c473d98ff50e49e80d9f4` |
| [gate-repair/checks.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/gate-repair/checks.json) | `462d2bba9a1cfd9b8dd2bb03a43c04f30b751eb18f85f8d4f8fd2fb8cb5efb41` |
| [protected.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/protected.json) | `a4b99aa8064c3a398da98122325dbb8537006a62e82d93d28adb357f20b129d9` |
| [baseline.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/baseline.json) | `243501dd6cbc1abca9477216b9a1c9b9c61b2d112d1378011a4445e2d7eee132` |
| [preservation-verification.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/preservation-verification.json) | `a0d53eee0bec4799a89e0c24634ab3f37f9c454d08e97c67a9958f1c4598f078` |
| [capture-inventory.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/capture-inventory.json) | `3f0ca59561c46b13c314d62d1aae7221d13a6ea9cbb2fee1780325ba623c4f06` |
| [metric-comparison.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/metric-comparison.json) | `5ed0ebb142da8628cf3a1cb4095aa938bd66fe738ea623c5401236fad13eeece` |
| [gallery-check.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/gallery-check.json) | `9527299e2a0d137f134c5c503da7ed8c0652f166479d52f03c01ddf6f12dde23` |
| [cleanup.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/cleanup.json) | `0c342670037e4aba44b570b0ea74e74d390b2951e2003adda1d21dbc9071cc18` |
| [before/metrics.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/metrics.json) | `c8b4d9f8f7ab8a7c833c4db7aa7b03b5b3fa31a79be28d2b90add291664c7e6e` |
| [before/metrics-v13.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/metrics-v13.json) | `74f0e7cc377c7389f71b06e7af0be474606b7d0d9177e205499dddb31273a5ca` |
| [after/metrics.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/metrics.json) | `eca0859c86f05d73450c1431175a7ccbd6fb5cccca0aa25c2614577829801ddf` |
| [audit/plan.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/audit/plan.json) | `065b6e316e5fa789654ab5bf69c2488295f1c2831637296556b6a787b4b7964d` |
| [audit/before.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/audit/before.json) | `02394157cba75cb9a6d19ac1a53cad1a86781296791a6f64f524e652da7425e4` |
| [audit/after.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/audit/after.json) | `c9297f2e708c10ac0e4ea769c4fed25f2d9b2e3288fe05df7075c052e1128c50` |
| [audit-comparison.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/audit-comparison.json) | `6097d4e3aac26494472811085fc37ce3b739fb0d9184e2b5f47a2a8d483654ce` |
| [fixed-after.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/fixed-after.json) | `631331ac2679efd0f3b0e21d6632489c6bcad7facfc355412123d0b2bd09349a` |
| [saved-displays.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/saved-displays.json) | `4b101f206f16d89b7612703147d9e371e697c653f06cad63d2bf6495e94375c2` |
| [metric-v13-dom-test.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/metric-v13-dom-test.json) | `6b8f378411953490815bd53f5cf0e9a58b1b043e3e462849ed4fc156484b595b` |
| [name-dom-test.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/name-dom-test.json) | `009a74e103a7c3b5bf3140e48ec89806af478f1a0c723bb283ff03305d6fa9c0` |
| [build.log](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/build.log) | `b7458265556199b27c7bb564648550316bf246ca78770f35ca329ac4d0fe3f5e` |
| [build-exit.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/build-exit.json) | `c571db9aa15e84157343aed342955be5e66c78daf7a2d8f26096f99b72d6e3d2` |
| [full-tests.log](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-tests.log) | `5d60ed7daae55f0c573071daa2292393bacf46ccff56d53c0fcab86f5bf53a79` |
| [full-tests-exit.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-tests-exit.json) | `42ee8a013745ae6beadcdf899677e16bc14aa8b6d85a582a4b5bd5dc89d6e26d` |
| [full-test-source-before.json](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/full-test-source-before.json) | `0838fbe7cb2487b5fe2869d7f02dcc66637a7486ebb05cf7af5bab2ac3eb5d4e` |

현재 측정 도구 SHA256: `149c040c99b4fcbac60a501b0c25160da9b87fd718cfb958866ff0076164f201`. 공통 값 pin SHA256은 `148a65071894c0f255898e575be9ac8288b8285c3255b9f422f7a452d36206e8`이며 red/blue/black/orange 값과 순서를 포함한다. 과거 contract/index/manifest 파일은 덮지 않았다.

최종 `verification.json`은 전체 검사 exit와 현재 소스/캡처/보존 검증을 함께 묶는다. 로컬 커밋 해시는 최종 답변으로 전달한다.
