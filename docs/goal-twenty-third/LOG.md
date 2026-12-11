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

## 판독 (장부 203~232, 30회, 실패 0, 재시도 0)
- 23회차 요청 30회(한도 30), 누적 232회. 모두 HTTP 200, `stop_reason` 정상. effort `xhigh`와 json_schema 답 양식을 Haiku 5.5가 그대로 받았다(400 없음).
- Haiku 30회 합계: 입력 158,991 · 출력 629,688(생각 527,622 포함) 토큰. 0.33달러, **1회 평균 0.011달러, 89.3초.**
- Sonnet 저장 답 30회(같은 사진): 입력 153,501 · 출력 260,502(생각 162,330) 토큰. 2.91달러, **1회 평균 0.097달러, 63.8초.**
- Haiku는 생각 토큰을 Sonnet의 3.3배 쓴다. 그래도 값은 약 1/9, 시간은 1.4배다.
- 채점 결과: `~/KeepBoard-private/round23/scores/h23.json`(SHA `6eaae918…`), `s23.json`(SHA `08f8cad8…`).

## 판정: Haiku는 구역 사진 8장 중 3장 통과, Sonnet 저장 답은 8장 중 8장
칸은 세 답의 "제자리/필수 · 틀린 표시 수"다. ✓는 그 답이 기준(제자리 90% 이상, 틀린 표시 5% 이하)을 채웠다는 뜻이다.

| 사진 | Haiku v3 | Sonnet 저장 답 |
|---|---|---|
| agricola-9104426-large | 50/53·2 ✓, 50/53·2 ✓, 47/53·5 ✗ | 53/53·2 ✓, 53/53·0 ✓, 53/53·0 ✓ (v1) |
| agricola-9315170 | 32/39·2 ✗, 33/39·1 ✗, 32/39·1 ✗ | 36/39·0 ✓, 37/39·0 ✓, 37/39·0 ✓ (v2) |
| sagrada-9690360-large | 19/19·2 ✗, 19/19·2 ✗, 19/19·2 ✗ | 19/19·0 ✓ 세 번 (v1) |
| sagrada-user20190811 | 31/32·0 ✓, 31/32·0 ✓, 31/32·1 ✓ | 31/32·0 ✓, 31/32·1 ✓, 32/32·1 ✓ (v2) |
| space-base-9483035 | 16/17·0 ✓, 16/17·17 ✗, 16/17·0 ✓ | 17/17·0 ✓ 세 번 (v1) |
| splendor-duel-9761570-large | 44/44·0 ✓ 세 번 | 44/44·0 ✓ 세 번 (v2) |
| splendor-duel-9795357 | 32/32·0 ✓, 32/32·0 ✓, 31/32·1 ✓ | 32/32·0 ✓ 세 번 (v1) |
| twilight-imperium-4-3704115 | 32/41·8 ✗, 36/41·3 ✗, 38/41·1 ✓ | 38/41·1 ✓, 39/41·0 ✓, 38/41·0 ✓ (v1) |
| (기록만) space-base-9713898-large | 46/46·0 ✓ 세 번 | 46/46·0 ✓, 46/46·0 ✓, 45/46·1 ✓ |
| (기록만) twilight-imperium-4-3788023-large | 107/151·36, 94/151·24, 98/151·21 ✗ | 99/151·16, 112/151·9, 117/151·15 ✗ |

- 구역 사진의 답 24개 중 통과: Haiku 14개, Sonnet 24개.
- 종류 건너뜀: Haiku는 구역 사진에서 0, 기록만 하는 TI4 전체 테이블 2회차에서 `trade` 1번. 개수 없는 묶음 0.

## Haiku가 미달한 곳과 원인
| 사진 | 무엇이 틀렸나 | 원인 |
|---|---|---|
| agricola-9104426-large 3회차 | 흰 자원 3줄이 정답 색과 다르고 재화 5개를 놓침, 판 밖 물건 2줄 | 색 다름 3, 종류 다름 2, 놓침 |
| agricola-9315170 세 번 | 방·밭 타일 1~3개, 울타리 2개, 가족 말 1개, 재화 1~2개를 놓침(제자리 82~85%). 틀린 표시는 1~2개 | 놓침이 주원인. 종류 다름 1~2, 빗나감 1 |
| sagrada-9690360-large 세 번 | 창문 판 자리에 주사위 2줄을 더 적음(주사위 20줄, 정답 18) | 개수 틀림(없는 주사위 2개) |
| space-base-9483035 2회차 | 카드 17장마다 `markers` 줄을 하나씩 더 적음 | 종류 다름 17 |
| twilight-imperium-4-3704115 1회차 | 지휘 토큰 4개를 모두 놓치고 그 자리를 `trade`로 적음, 함선 4개 놓침 | 종류 다름 8, 놓침 9 |
| twilight-imperium-4-3704115 2회차 | 3개 묶음 줄 2개가 실제보다 1개씩 많음, `trade` 1줄 | 개수 틀림 2, 종류 다름 1, 빗나감 1 |

- 통과한 3장(사그라다 봉인, 스플렌더 2장)은 Sonnet과 같은 수준이다. 물건이 크고 종류가 뚜렷한 사진이다.
- 미달한 5장의 공통점: 작은 나무 조각(아그리콜라), 비슷하게 생긴 종류(TI4의 지휘 토큰과 교역품, 스페이스 베이스의 마커)에서 종류를 바꿔 적거나 놓친다. 같은 사진에서도 답마다 결과가 크게 다르다(스페이스 베이스 0·17·0, TI4 8·3·1).

## 참고 시험: Haiku 하위 에이전트 (판정에 넣지 않음, 유료 API 0회)
- Claude Code의 Haiku 하위 에이전트 8개에게 구역 사진을 한 번씩, 같은 요청문·같은 크기 사진으로 읽혔다. 8개 모두 양식에 맞는 답을 냈다(JSON 풀림).
- 같은 채점으로 8장 중 2장만 기준을 채웠다(스플렌더 2장). 나머지: 아그리콜라 37/53·27/39, 사그라다 개발 19/19(틀린 표시 2), 사그라다 봉인 28/32, 스페이스 베이스 15/17(틀린 표시 16), TI4 34/41.
- API 판독(effort xhigh)보다 낮다. 틀리는 모양은 같다(사그라다 주사위 2줄 추가, 스페이스 베이스 마커 줄). 답 모양 강제와 effort 설정이 없는 조건이다. 자료: `~/KeepBoard-private/round23/agent/`, `scores/agent.json`.

## 배치 API (문서만 확인, 판독 0회)
- **지금 요청은 배치로 보낼 수 있다.** 다만 저장 직후 화면에 결과를 보여 주는 지금 흐름에는 맞지 않는다(대부분 1시간 안, 길면 24시간).
- 답 양식: [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) "Feature compatibility — Works with: Batch processing: Process structured outputs at scale with a 50 percent discount".
- 생각·사진·모델: [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) "Almost any request you can make to the Messages API can be included in a batch. This includes: Vision … Extended thinking". 지원 모델 목록에 `claude-sonnet-5-5`, `claude-haiku-5-5`가 있다. "All usage is charged at 50 percent of the standard API prices."
- 배치에서 안 되는 것: `stream`, `speed`, `fallbacks`, `max_tokens: 0`. 우리 요청은 스트리밍으로 받고 있어 배치로 보내려면 `stream` 없이 보내야 한다(요청 본문의 나머지는 그대로).
- adaptive thinking이라는 낱말이 배치 문서에 따로 적혀 있지는 않다("Extended thinking"으로 적혀 있다). 실제 배치 요청은 보내 보지 않았다.

## 한계
- 10장 모두 결과를 본 개발 사진이고 3회씩이다. Sonnet 쪽은 양식이 v1·v2라 모델만 다른 비교가 아니다.
- 기본 판독기는 바꾸지 않았다.

## 마감 확인 (2026-12-11)
- 전체 `npm test`: 2,176개 중 통과 2,175, 실패 0, 건너뜀 1. `npm run build`: 통과. 이번 회차에 바뀐 것은 `docs/goal-twenty-third/`와 `PROJECT_CONTEXT.md`뿐이다.
