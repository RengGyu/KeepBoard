# 23회차 기록: v3 양식으로 Haiku 5.5 (2026-12-11)

규칙: [PREREG.md](PREREG.md). 판독 전 커밋과 PREREG SHA-256은 아래 "판독 전"에 적는다.

## 판독 전 (판독 0회, 누적 202회)
- 스크립트: `scripts/read.mts`(22회차 복사본, 모델·정답 위치·한도만 바꿈), `scripts/run.sh`, `scripts/score.mts`(20회차 채점 스크립트 복사본).
- 10장 모두 `read.mts h <사진> 1 … --dry`가 요청 직전 단계까지 통과했다(모델 `claude-haiku-5-5`, 양식 `by-kind-single-v3`, effort `xhigh`, 값 양식 `plain-text-v1`).
- 저장된 Sonnet 답을 먼저 쟀다(`score.mts s23`): 구역 사진 8장 중 8장 통과.
- 규칙 문서 커밋 `cee34ec`, `PREREG.md` SHA-256 `f60dc7e96d6756f47061fbf68b186230c37acdffb41baa1b34b6d9f081f16d02`. 이 뒤에 판독을 보냈다.

## 보정 1: 판독 스크립트의 요약 줄 오류 (2026-12-11, 점수를 보기 전)
- 첫 판독 2회(장부 203, 204: `agricola-9104426-large` 1·2회차)는 HTTP 200으로 답이 저장됐다. 그런데 `read.mts`가 답을 저장한 뒤 요약을 적는 줄에서 멈췄고 `outcome.json`을 실패로 적었다. 22회차 정답에만 있는 칸(`kindsRequired`)을 읽으려 했기 때문이다(21회차 정답에는 없다). 예행(`--dry`)은 이 줄까지 가지 않아 잡지 못했다.
- 판독이 실패한 것이 아니므로 다시 보내지 않았다. 반복 실행을 멈추고(보내던 2회차는 끝까지 받음) 아래만 고쳤다. 요청, 정답, 채점기, 채점 스크립트, 판정 규칙은 그대로다. 이때까지 Haiku 답의 점수는 보지 않았다.
  - `scripts/read.mts`: 요약 줄 한 곳을 21회차 스크립트의 줄로 바꿨다(정답의 필수 종류를 `objects`에서 센다). 요청을 만드는 부분은 같다.
  - `scripts/repair-outcome.mts`(새 파일, 통신 없음): 저장된 답으로 두 판독의 `outcome.json`을 다시 썼다. 멈췄던 기록은 `outcome-script-error.json`으로 남겼다. `native.sse`, `plan.json`, 장부는 건드리지 않았다.
- 남은 28회는 고친 `read.mts`로 보낸다.
