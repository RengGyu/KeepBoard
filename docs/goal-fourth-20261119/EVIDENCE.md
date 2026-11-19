# 재검증 근거

라운드 원자료는 `/Users/jeonggyuju/KeepBoard-private/goal-fourth-20261119/`에 있다. 요약 명세는 `supervisor/evidence-manifest.json`, SHA-256 `0cea81ee77265b8abf01b2cf1a26faddba432848e39ab404fc3013ac8a68328b`, 주요 산출물 142개다. 점수 파일·대용량 캡처·원본 및 테스트 로그는 private에 보관했다.

| 확인할 내용 | private의 상대 경로 |
|---|---|
| 저장 보존의 합성·과거 응답 재검증 | `retention/HANDOFF.md`, `retention/SHA256SUMS.json`, `supervisor/retention-check/` |
| 62개 호출 지연·요청·앱 경계, 해시 검산 | `latency/artifact-manifest.json`, `supervisor/latency-proof.json` |
| 새 사진 8건의 원응답, 입력 비교 | `photo-trial/run/delivery-manifest.json`, `supervisor/new-calls-verified.json` |
| 조건을 가린 점수와 저장 실물 ID | `grade/manifest.json`, `supervisor/scores-qualified.json`, `supervisor/wing-projected-relations.json` |
| 두 실행 경로 동등성, 브라우저 시각, 캡처 | `timing/supervisor-02/strict-normalization-recheck.json`, `timing/supervisor-02/results.json`, `timing/supervisor-02/<사진>/<엔진>-<순서>/` |
| 전체 시험·빌드·수정·재개 | `gates/coverage/`, `gates/catalog/`, `gates/catalog-02/`, `gates/integrated/` |
| 120팩 저장과 고정 회귀·합성 감사 | `gates/stages/save-120/verified.json`, `gates/stages/` |

[62건의 공개 요약 원장](CALLS.csv) · [8건의 새 원장](NEW-CALLS.csv) · [48개 화면 시각](DISPLAY-TIMES.csv) · [봉인 점수 경로와 SHA](score-pins.json)
