# 20회차 기록

브랜치 `round20/list-contract` (기준 `1d3e751`, 푸시 없음). 비공개 자료는 `~/KeepBoard-private/round20/`.

## 새 판독 전에 고정한 것 (2026-12-04, 새 양식 판독 0회, 누적 요청 113회)
규칙: [PREREG.md](PREREG.md). 코드 커밋 `a574b70`(양식, 채점기, 핀 이름표, 시험).

| 파일 | SHA-256 |
|---|---|
| `docs/goal-twentieth/PREREG.md` | `a23b29efac09183fc9c221f43670f7381bacad5c8e05fd0b6c6d6d7318632913` |
| `docs/goal-twentieth/scripts/read.mts` | `bfc585831fcda1ca57a6c9ff6d9fafef9b2b783dbd0879c20ad1342f69399dea` |
| `docs/goal-twentieth/scripts/score.mts` | `852cae8798dcd22721cbb61c7df63fcb3452a3692030948de6cd81d7be9236ea` |
| `tools/photo-map/pinScore.ts` (채점기) | `6dc4a1a7c11879dc481f48ccde2f593d10f2769c82320adb2cbbbbcf8970dc68` |
| `shared/mergeReads.ts` (합치기, 19회차와 같음) | `cff99512fa677b96f5054d0c05398fa78d914d8af943e43facaa36aba88b53b9` |
| `server/ai/claudeListWire.ts` (새 양식) | `055d078fb3d93620dcdc3faa9f3b10a783c65bdaac60569f62c959af72281fee` |
| `server/ai/claudeGameReader.ts` | `221a16627f18f518c60bfd66530ea9e247a8073bf9430977ac8b536e11ec3a39` |
| `~/KeepBoard-private/round20/SEALS.json` (정답 10개의 SHA) | `515d918649367cbb77719b89c74031bbf9f85dfa141b35c2a6e1a58daf8e363a` |
| `~/KeepBoard-private/round20/truth-fixes.json` (정답 수정 전후) | `54267024d29fab24cb33431d6d0e263ce4d6b91b7c06d145cff696641a7314a2` |

정답 파일(20회차 복사본, `~/KeepBoard-private/round20/truth/`)
| 사진 | SHA-256 | 19회차에서 바뀜 |
|---|---|---|
| agricola-9104426-large | `886583e4878ab4e2022dfdcae156eefac200c2b3c1686e774400686e7a0c853a` | 아니요 |
| agricola-9315170 | `16820a91b4acbf84c5d4b74aab9111248fd333b3ba888b52c73ba77c5af3d9ae` | 아니요 |
| sagrada-9690360-large | `d36e4fe3ad37e681d4045221ac2f8ee412f20e8a3d901532710cfef4eca1b99f` | 아니요 |
| sagrada-user20190811 | `5f4d9853ac1d9ee7a348feca34b15a9778c89053f8603b8c1618b3ab5fb94485` | 예 (예전 `fe04485867b18336…`) |
| space-base-9483035 | `7a77a3899bbcc96bee439e04e33313cc0090fdde3f66b3128dc0427a25e76fb4` | 예 (예전 `56a4a499ae5d1beb…`) |
| space-base-9713898-large | `b240dc594864badab9970804b15f5427b0cce3367ed1c0f08dc8dc7722aca60f` | 아니요 |
| splendor-duel-9761570-large | `b90a2059de0e4d72f53cd195b64fc6f0f70cc5b7c65477866b50d7e378e66a7b` | 아니요 |
| splendor-duel-9795357 | `71126fc6aeaef4945403cdb95a17fe9a61b335a402f14d0c7798f64eb7755c0c` | 아니요 |
| twilight-imperium-4-3704115 | `02c1016434f9898642ca8a9c79dae427ffc2a7ba7da48ec4d07b16c7e48095e8` | 예 (예전 `62c9515494298e57…`) |
| twilight-imperium-4-3788023-large | `6616766c25399418c8a00e0a67bad42ac7160bf277a297becfae34ffbad09d29` | 예 (예전 `1a13d3245a884c2e…`) |

## 문서 확인 (코드 전에, Anthropic 공식 문서)
- structured outputs: `required`와 `additionalProperties:false` 지원(객체마다 필수), `anyOf` 지원(단 `type`·`properties`와 같은 자리에 둘 수 없음), `minimum`·`maximum`·`minLength`와 배열 길이 제약(0·1 밖)은 미지원, enum은 문자열·숫자·불리언·null만.
- 출력 순서: 속성은 양식에 적힌 순서대로 나온다. 단 필수 속성이 먼저, optional이 뒤다. 순서가 중요하면 모두 필수로 두라고 적혀 있다.
- 복잡도 한도: strict 도구 20개, optional 항목 합계 24개, either-or 항목(`anyOf` 또는 type 목록) 합계 16개. 그 밖에 문서에 숫자가 없는 내부 한도가 있고 넘으면 400 "Schema is too complex for compilation", 컴파일 제한 시간 180초.
  https://platform.claude.com/docs/en/build-with-claude/structured-outputs (JSON Schema limitations, Property ordering, Schema complexity limits)
- 생각을 반드시 하게 하는 방법: 문서에 없다. "No level guarantees a thinking block on every request." effort를 `xhigh`·`max`로 올리면 더 자주·깊게 생각하지만 보장은 아니다. 생각 토큰은 출력 토큰으로 과금된다(Sonnet 5.5 출력 백만 토큰당 10달러). 이번에는 켜지 않았다(effort `high` 그대로).
  https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking (Effort levels) · https://platform.claude.com/docs/en/build-with-claude/effort

## 정답 독립 검토 (새 판독 전)
하위 에이전트 1이 정답 그림 10장(전체 + 네 구역 확대)과 원본만 보고 검토했다. 판독 결과와 점수 파일은 열지 않게 했다.
- 명백 4건: 모두 고쳤다(PREREG 7절). 고치기 전에 원본을 확대해 하나씩 다시 봤다.
- 애매 5건: 고치지 않았다(PREREG 7절, `truth-fixes.json`의 `notFixed`).
- 없음: agricola 2장, sagrada-9690360-large, space-base-9713898-large, splendor-duel 2장.

## 기준선: 19회차 저장 답을 새 채점기로 (판독 0회)
`npx tsx docs/goal-twentieth/scripts/score.mts baseline` → `~/KeepBoard-private/round20/scores/baseline.json`, SHA-256 `851ab6ef58a97d639fe123d2a6615c4ac10780864139e329ee8e75fdaf33e345` (두 번 돌려 같은 값).
표기: 인정/필수 정답 w틀린 표시/표시 무게.

| 사진(필수) | 세 짝 1+2 · 1+3 · 2+3 (개수 채점) | 판정 | 한 번씩 1 · 2 · 3 | 예전 규칙 세 짝 | 건너뛴 판독 수 | 개수 없는 묶음 수 |
|---|---|---|---|---|---|---|
| agricola-9104426-large (53) | 51 w0/52 · 51 w0/52 · 49 w1/50 | 통과 | 51 · 48 · 49 | 51 · 51 · 49 /53 | 0 | 2 |
| agricola-9315170 (47) | 34 w1/35 · 34 w1/35 · 32 w2/34 | 미달 | 32 · 26 · 31 | 34 · 34 · 32 /47 | 1 | 16 |
| sagrada-9690360-large (19) | 19 w0/19 ×3 | 통과 | 19 · 19 · 19 | 19 ×3 /19 | 0 | 0 |
| sagrada-user20190811 (32) | 31 w0/39 · 31 w0/38 · 31 w0/31 | 통과 | 31 · 31 · 31 | 31 ×3 /32 | 0 | 1 |
| space-base-9483035 (17) | 17 w0/17 · 17 w0/17 · 16 w1/17 | 미달 | 17 · 16 · 17 | 17 · 17 · 16 /17 | 0 | 0 |
| space-base-9713898-large (46, 기록만) | 21 w0/21 · 24 w0/24 · 24 w0/24 | 미달 | 21 · 21 · 21 | 21 · 24 · 24 /46 | 0 | 3 |
| splendor-duel-9761570-large (44) | 44 w0/44 ×3 | 통과 | 44 · 34 · 44 | 44 ×3 /44 | 0 | 8 |
| splendor-duel-9795357 (32) | 32 w0/34 ×3 | 통과 | 32 · 32 · 32 | 32 ×3 /32 | 0 | 0 |
| twilight-imperium-4-3704115 (39) | 27 w1/28 ×3 | 미달 | 26 · 26 · 27 | 15 · 16 · 16 /24 (타일별) | 3 | 4 |
| twilight-imperium-4-3788023-large (151, 기록만) | 45 w5/50 · 45 w4/50 · 41 w6/47 | 미달 | 43 · 38 · 22 | 23 · 24 · 18 /120 (타일별) | 3 | 0 |

- 기준선의 문: G1 미달(30회 중 7회에서 종류를 건너뜀: 아그리콜라 봉인 1회 `cards`, TI4 봉인 3회 `cards`, TI4 개발 3회 `cards`·`command`·`trade`), G2 미달(개수 없는 묶음 34줄, 11회), G3 미달(8장 중 5장 통과: 아그리콜라 봉인, 스페이스 베이스 봉인, TI4 봉인 미달).
- G4의 대상(기준선에서 세 짝 모두 통과): agricola-9104426-large, sagrada-9690360-large, sagrada-user20190811, splendor-duel-9761570-large, splendor-duel-9795357.
- 한 번 읽은 답 셋이 모두 통과하는 사진: 4장(아그리콜라 개발, 사그라다 2장, 스플렌더 봉인).
- 채점기 확인: 정답이 바뀌지 않은 사진의 예전 규칙 점수가 19회차 기록과 같다(아그리콜라 봉인 34·34·32 w1/35·1/35·2/34, 스플렌더 봉인 32 w0/34, 개발 5장 51·51·49, 19, 21·24·24, 44, TI4 23·24·18).
- 정답 수정의 영향(예전 규칙, 같은 답): 사그라다 봉인 30 w1 → 31 w0, 스페이스 베이스 봉인 16·16·15 → 17·17·16(짝 2+3은 여전히 미달), TI4 봉인 15·16·16 /24 그대로.
- 기준선 30회의 토큰: 입력 148,599, 출력 102,616(그중 생각 34,004), 평균 23.0초, 약 1.32달러(이미 낸 비용).
