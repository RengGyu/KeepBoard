# 23회차 기록: v3 양식으로 Haiku 5.5 (2026-12-11)

규칙: [PREREG.md](PREREG.md). 판독 전 커밋과 PREREG SHA-256은 아래 "판독 전"에 적는다.

## 판독 전 (판독 0회, 누적 202회)
- 스크립트: `scripts/read.mts`(22회차 복사본, 모델·정답 위치·한도만 바꿈), `scripts/run.sh`, `scripts/score.mts`(20회차 채점 스크립트 복사본).
- 10장 모두 `read.mts h <사진> 1 … --dry`가 요청 직전 단계까지 통과했다(모델 `claude-haiku-5-5`, 양식 `by-kind-single-v3`, effort `xhigh`, 값 양식 `plain-text-v1`).
- 저장된 Sonnet 답을 먼저 쟀다(`score.mts s23`): 구역 사진 8장 중 8장 통과.
- 규칙 문서 커밋 `cee34ec`, `PREREG.md` SHA-256 `f60dc7e96d6756f47061fbf68b186230c37acdffb41baa1b34b6d9f081f16d02`. 이 뒤에 판독을 보냈다.
