# 23회차: 지금 양식(v3)으로 Haiku 5.5를 읽혀 본다 (판독 전에 적음, 2026-12-11)

이 문서는 판독을 보내기 전에 쓰고 커밋한다. **판독 결과를 본 뒤에는 이 문서, 요청문, 정답, 채점기, 채점 스크립트를 고치지 않는다.** 고칠 것이 보이면 보고에만 적는다.
사용자 지시(2026-12-11): "새 양식(v3)으로 Haiku 5.5를 시험한다. 목적은 원가다(지금 저장 1회 약 1,000원)." 유료 판독 최대 30회, 재시도 0회. 기본 판독기는 바꾸지 않고 결과만 낸다.

## 판독기
- 기본 판독기(`CLAUDE_IDENTITY`)와 모든 것이 같고 **모델만 `claude-haiku-5-5`**: 양식 `by-kind-single-v3`, 한 번 읽기, 색·종류 값 받기(`plain-text-v1`), 픽셀 상자 `pixel-xyxy-v2`, adaptive thinking, `max_tokens` 64000, 사진은 자르지 않는다.
- **effort는 `xhigh`** 로 한다. 근거: 공식 문서 [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) "Claude Haiku 5.5 supports all five effort levels, and `medium` is the default." 같은 문서가 `xhigh`·`max`에서는 `thinking: disabled`만 400이고 adaptive thinking을 쓰라고 한다. 우리 요청은 adaptive다. (2026-12-11 확인)
- 요청 본문은 Sonnet 기본 판독과 모델 이름 한 곳만 다르다(`scripts/read.mts`가 `{...CLAUDE_IDENTITY, model}`로 만든다).

## 사진과 정답
- 20회차 개발 사진 10장을 3회씩, 30회. 사진 순서: 구역 사진 8장 먼저, 기록만 하는 2장은 마지막.
- 정답은 21회차 복사본(`~/KeepBoard-private/round21/truth/`, 봉인 `round21/SEALS.json`) 10장 그대로. 바꾸지 않는다.
- 채점기는 지금 것(`tools/photo-map/pinScore.ts`의 개수 채점) 그대로다. `scripts/score.mts`는 20회차 채점 스크립트의 복사본이고 답의 위치, 판독기 확인, 기본 정답 위치, 비용 단가만 다르다.

## 판정
- **사진 통과 = 세 답 각각 제자리 90% 이상이고 틀린 표시 5% 이하.** 실패한 판독은 통과가 아니다.
- 구역 사진 8장으로 본다. `twilight-imperium-4-3788023-large`(TI4 전체 테이블)와 `space-base-9713898-large`(스페이스 베이스 개발 사진)는 20회차와 같이 기록만 한다.
- 이번 회차는 통과 장 수만 낸다. 기본 판독기를 바꾸는 조건은 정하지 않는다(사용자 지시).
- 함께 적는 것: 틀린 표시가 나온 줄의 원인(종류 다름 / 개수 틀림 / 빗나감), 판독 1회 평균 비용·시간, 종류 건너뜀, 개수 없는 묶음, 실패한 판독.

## Sonnet과 견주기 (무료, 판독 0회)
- 같은 사진의 저장된 Sonnet 5.5 답을 같은 채점 스크립트·같은 정답으로 다시 잰다(`score.mts s23`).
- **저장된 Sonnet 답은 v3가 아니다.** 21회차에 다시 읽은 3장(`agricola-9315170`, `sagrada-user20190811`, `splendor-duel-9761570-large`)은 v2, 나머지 7장은 20회차 변형 D(v1)다. 모두 effort xhigh, 한 번 읽기다. 값 양식이 없던 때의 답이라 값 양식을 켜고 읽는다(21회차 기록: 켜도 한 번 읽은 답의 점수는 같다).
- 판독 전에 재 둔 값: 구역 사진 8장 중 8장 통과, 답 30개 중 27개 통과(미달 3개는 TI4 전체 테이블), 판독 1회 평균 63.8초·약 0.097달러(`round23/scores/s23.json`).

## 비용 단가
- Haiku 5.5: 입력 0.10달러, 출력 0.50달러 / 100만 토큰(프롬프트 10만 토큰 이하). Sonnet 5.5: 2달러, 10달러. 생각 토큰은 출력에 들어간다.

## 보내는 법
- `scripts/run.sh`와 `scripts/read.mts`로만 보낸다. 요청마다 장부(`~/KeepBoard-private/round19/calls.json`, `round:23`, `turn:1`)에 먼저 적는다. 스크립트가 23회차 요청을 30회에서 막는다. 재시도 0회. 키 파일은 열지 않는다(경로만 넘긴다).
- HTTP 400·401·402·403이면 그 자리에서 멈추고 보고한다. 그 밖의 실패(과부하 등)는 실패한 답으로 적고 다음으로 간다. 실패한 답은 다시 보내지 않는다.
- 판독 전 누적 요청 202회.

## 따로 하는 참고 시험 (판정에 넣지 않음, 유료 API 0회)
- 사용자 지시: "하위에이전트 얕은 모델로 따로 테스트도 진행". Claude Code의 Haiku 하위 에이전트에게 구역 사진 8장을 한 번씩, 같은 요청문과 같은 답 모양으로 읽힌다. 사진은 API에 보내는 것과 같은 크기의 사본을 준다.
- API 판독과 다른 점: 답 모양을 강제하지 못한다(json_schema 없음), effort를 정하지 못한다, 에이전트 도구가 사진을 다시 줄일 수 있다. 그래서 통과·미달을 세지 않고 줄 수와 점수만 참고로 적는다. 답이 양식에 맞지 않아 풀리지 않으면 "풀리지 않음"으로 적는다.

## 배치 API (문서만 확인, 판독 없음)
- 지금 요청(json_schema 답 양식, adaptive thinking, 사진 입력)이 배치에서 되는지 공식 문서로만 확인해 LOG에 주소와 함께 적는다.

## 미리 적는 한계
- 10장 모두 결과를 본 개발 사진이다. 새 봉인 사진 시험이 아니다.
- 양식 v2·v3의 문장은 이 사진들 가운데 일부의 Sonnet 답을 보고 정했다. Haiku에게 유리한지 불리한지는 모른다.
- Sonnet 쪽은 양식이 달라(v1·v2) 모델만 다른 비교가 아니다.
- 정답은 AI가 그렸다.

## 판독 전 파일 SHA-256
| 파일 | SHA-256 |
|---|---|
| `scripts/read.mts` | `082d266b53760bbac11a27f071eba360539386e68131a655e89f804e2eb25936` |
| `scripts/run.sh` | `0ccb16a851199a727884883cacd9c748ae8641a9072f809ec2a605dd55da4876` |
| `scripts/score.mts` | `7ed9c22c9e385a086431ec9cd868aada5d0569f5934cce999c60096f4919ba47` |
| `tools/photo-map/pinScore.ts` | `3bfae12cf0f5c0cdb40373af4c1064fea755efed3db61a0bcb10ed52f5d4659f` |
| `server/ai/claudeListWire.ts` | `daa81c65a8578247a3a3944b0e9a6815e79bcdeb89d6a1a0daa46fe865d2b1cc` |
| `server/ai/claudeGameReader.ts` | `6fbadd051c5ad5f7688bba01d0d214e83594caec65650315d7c4a907e4f7556c` |
| `~/KeepBoard-private/round21/SEALS.json` | `b1aaa66d0258e77eccb68fda21811860b0a424074a8ab2d070be0a3398975171` |
| `~/KeepBoard-private/round23/scores/s23.json` | `08f8cad8247484c073a8093b867cd880f40437c3482a4275eb94025769b04026` |
