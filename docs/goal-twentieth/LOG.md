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

## 시범 판독 (2026-12-04, 요청 6회, 누적 119회): TI4 요청이 양식 크기로 거절돼 멈춤
규칙 커밋 `a1f8838` 뒤에 보냈다. PREREG 4절대로 **여기서 멈췄다. 나머지 8장(24회)은 읽지 않았다.** 규칙·정답·채점기는 고치지 않았다(SHA 그대로).

| 장부 번호 | 사진 | 회 | 결과 | 생각 토큰 | 출력 토큰 | 줄 수 | 시간 |
|---|---|---|---|---|---|---|---|
| 114 | twilight-imperium-4-3704115 | 1 | **HTTP 400 거절** | - | - | - | - |
| 115 | twilight-imperium-4-3704115 | 2 | **HTTP 400 거절** | - | - | - | - |
| 116 | twilight-imperium-4-3704115 | 3 | **HTTP 400 거절** | - | - | - | - |
| 117 | agricola-9315170 | 1 | 완료 | 0 | 1,865 | 26 | 14.1초 |
| 118 | agricola-9315170 | 2 | 완료 | 0 | 1,899 | 27 | 13.8초 |
| 119 | agricola-9315170 | 3 | 완료 | 0 | 1,878 | 26 | 13.1초 |

- 거절 사유(응답 원문): `invalid_request_error` "The compiled grammar is too large, which would cause performance issues. Simplify your tool schemas or reduce the number of strict tools." 문서에 숫자가 없는 내부 한도다. either-or 0개, optional 0개여도 걸렸다.
- 같은 양식이 종류 4개(아그리콜라, 양식 3,587자)는 통과하고 종류 5개(TI4, 4,443자)는 거절됐다. 줄마다 넣은 개수 값 목록(1~99)이 종류 수만큼 되풀이되는 것이 가장 큰 덩어리다. 같은 크기 기준으로 보면 120개 게임 중 11개는 TI4 이상(거절될 크기), 70개는 아그리콜라 이하, 39개는 그 사이(모름)다.
- **내 실수**: 첫 400을 본 뒤 멈추지 않고 같은 TI4 요청을 2번 더 보냈다(반복문이 실패에서 멈추지 않았다). 거절된 요청은 토큰이 없어 비용은 0으로 계산했지만 장부에는 3회로 남았다.
- 비용: 읽힌 3회 입력 23,469·출력 5,642 토큰, 약 0.10달러. 요청문 입력이 사진당 4,320 → 7,823 토큰으로 늘었다(양식이 커진 만큼).

### 읽힌 아그리콜라 봉인 사진(47) 채점 (`score.mts v20`, 결과 `~/KeepBoard-private/round20/scores/v20-pilot.json`, SHA-256 `58407e7beee50d11f9e37021a30df2694ee5b60f325b35893bdca4e9dbd8cb24`)
| | 세 짝 1+2 · 1+3 · 2+3 (개수 채점) | 한 번씩 | 예전 규칙 세 짝 | 건너뛴 판독 | 개수 없는 묶음 | 생각 토큰 |
|---|---|---|---|---|---|---|
| 기준선(예전 양식) | 34 w1/35 · 34 w1/35 · 32 w2/34 | 32 · 26 · 31 | 34 · 34 · 32 | 1/3 | 16 | 2,066 · 1,335 · 1,273 |
| 새 양식 | 25 w3/28 · 25 w3/28 · 22 w1/23 | 24 · 22 · 22 | 22 · 22 · 21 | 0/3 | 0 | 0 · 0 · 0 |

- 종류별(짝 1+2): 방·밭 4/7(기준선 7/7), 가족·울타리·외양간 2/20(기준선 9/20), 자원 17/17(16/17), 카드 2/3(2/3).
- G1, G2는 이 3회에서는 채워졌다(건너뜀 0, 개수 없는 묶음 0). 그러나 제자리는 **나빠졌다**(34 → 25).
- 왜 나빠졌나(답을 풀어 본 것): 울타리를 개수 없는 묶음 대신 "q=1, 우리 전체를 감싼 큰 상자" 2줄로 적었다. 양식은 개수 없는 묶음을 막았지만, 모델은 세지 않고 "한 물건"이라고 적었다. 방·밭 타일도 7개 중 4개만 적었다. 세 번 모두 생각 토큰이 0이었다(기준선은 1,273~2,066).
- 자원은 닿은 것을 개수 묶음으로 적었고(q=2, q=3) 대부분 인정됐다.

### 문 판정
- G1: 판정 못 함(30회 중 3회만 읽힘. 읽힌 3회는 건너뜀 0).
- G2: 판정 못 함(읽힌 3회는 0줄).
- G3: 미달(읽힌 1장 미달, TI4 봉인 사진은 요청 거절, 6장은 읽지 않음).
- G4: 판정 못 함(기준선 통과 5장을 읽지 않음).

### 지금 브랜치 상태 (주의)
제품 기본 판독기 정보에 `listWire:'by-kind-v1'`이 켜져 있다. 이대로면 TI4의 상자 전용 읽기가 400으로 실패한다(확인함). 양식이 TI4만큼 크거나 더 큰 다른 게임 10개도 같은 이유로 실패할 것으로 본다(크기로 미룬 것, 확인 안 함). **이 브랜치는 이대로 병합하면 안 된다.** 양식을 줄이는 수정은 결과를 본 뒤라 하지 않았다.

## 확인 (2026-12-04, 코드 커밋 `a574b70` 그대로)
- 관련 시험: `claude-list-wire`(13), `claude-game-reader`, `claude-pixel-boxes`, `merge-reads`, `pin-score`, `pin-layer` 합계 74개 통과, 실패 0. 새 시험은 먼저 쓰고 실패를 본 뒤 통과시켰다(단계별 커밋은 나누지 않았다).
- 전체 `npm test`: 2,122개 중 통과 2,121, 실패 0, 건너뜀 1(약 16분). `npm run build`: 통과.
- 첫 전체 실행은 63개가 실패했다. 모두 `ENOENT`였다: 새 작업 폴더에는 git이 무시하는 자료 폴더 네 개(`docs/outside-eight-semantics-20261115`, `real-photo-review-20261110`, `rule-values-20261115`, `state-template-instances-20261115`)가 없었다. 기준 작업 폴더에서 복사한 뒤 다시 돌려 위 결과를 얻었다(복사본은 커밋되지 않는다).
- 예전 판독기 정보로 만든 요청은 고치기 전 코드와 바이트까지 같다(19회차 봉인 5장의 저장된 계획으로 대조).

## 다음에 고칠 것으로 적어만 두는 것 (고치지 않음)
1. 양식 크기: 줄의 개수 값 목록(1~99)이 종류마다 되풀이돼 내부 한도를 넘었다. 후보는 (가) `q`를 값 목록 없는 필수 정수로 두고 1 미만은 해석 단계에서 세기(이미 세고 있다), (나) 줄 모양을 `$defs`에 한 번만 두고 `$ref`로 가리키기, (다) 값 목록을 줄이기다. 어느 것이 통과하는지는 보내 봐야 안다.
2. 양식만으로는 "하나씩"이 되지 않았다. 아그리콜라 울타리는 개수 없는 묶음 대신 "우리 전체 한 줄(q=1)"이 됐다. 생각 토큰이 0이 된 것과 함께 봐야 한다(문서상 생각을 반드시 하게 하는 설정은 없고, effort를 올리면 더 자주 생각한다).
3. 판독 스크립트의 반복 실행은 첫 실패에서 멈추게 한다(이번에 거절된 요청을 2번 더 보냈다).
4. 합치기는 묶음 한 줄과 낱개 여러 줄을 같은 물건으로 보지 못한다(이번에 고치지 않기로 한 것).
5. 글자 값(색·종류)이 `format-invalid`로 버려지는 문제는 그대로다(19회차 5번).

## 보정 1: 변형 A·B·C 판독 전에 고정한 것 (2026-12-04, 감독 2차 지시, 누적 요청 119회)
규칙: [PREREG.md](PREREG.md) 끝의 "보정 1". 코드 커밋 `ffbb694`(양식 줄이기, 세는 변형, 합치기 규칙, 기본 판독기는 19회차 양식).

| 파일 | SHA-256 |
|---|---|
| `docs/goal-twentieth/PREREG.md` (보정 1 포함) | `1dcb7109b25e0a253a8c5d4d7438df0068602076563870f638c7f6fbb5324fa0` (예전 `a23b29ef…`, 본문은 그대로 두고 끝에 덧붙임) |
| `docs/goal-twentieth/scripts/read.mts` | `ee7b3e0c45dd2fdb45345a05ea722a03cb47083609974960752c16c7528935f2` |
| `docs/goal-twentieth/scripts/run.sh` | `390a5fe10a378b6f7b15304d00cdf07311223ab4149efc8eabc82ac37059dd28` |
| `docs/goal-twentieth/scripts/score.mts` | `21c0befb2a2d8f9319c5107ed6990abac469a6a41ff53fdb3289c11860c4978c` |
| `tools/photo-map/pinScore.ts` (채점기, 그대로) | `6dc4a1a7c11879dc481f48ccde2f593d10f2769c82320adb2cbbbbcf8970dc68` |
| `shared/mergeReads.ts` (합치기, 바뀜) | `d7242a032b3af2a3b79d91428e2fa37b429edc9d569211762b0a9c1d1331f54d` (예전 `cff99512…`) |
| `server/ai/claudeListWire.ts` | `90da1c4ab201cd031f276794ba9b9e4b5acff62ad90a4315f18ef67961ee420e` |
| `server/ai/claudeGameReader.ts` | `37bc57443f0e23e2ff6037d7fa9368b074be7a975bfbce3e9fdfdad4dff1731d` |
| `~/KeepBoard-private/round20/SEALS.json` (정답, 그대로) | `515d918649367cbb77719b89c74031bbf9f85dfa141b35c2a6e1a58daf8e363a` |

- 문서 확인: `$ref`·`$defs`는 지원된다(재귀와 바깥 `$ref`만 안 됨). effort `xhigh`는 Sonnet 5.5에서 유효하다(다섯 단계, 기본 `high`). 주소는 위 "문서 확인" 절과 같다.
- 양식 크기(TI4, 종류 5개): 거절된 첫 양식 4,443자 → A·C 1,026자, B 1,766자. either-or 0개, optional 0개는 그대로다.
- 기준선 다시 확인: 고친 채점 스크립트로 19회차 답을 다시 돌려 숫자 1,750개가 모두 같았다(`~/KeepBoard-private/round20/scores/baseline-amend1.json`, SHA-256 `0e82db5582c6b77b03cff5ea1e1e553495f1dab473180c32cd66de85b029eb11`. 새 칸이 생겨 파일 SHA만 다르다). 고르는 규칙의 기준선 값: 아그리콜라 봉인 세 짝 최저 32/47, TI4 봉인 27/39.
- 기준선의 "구조물을 한 줄로 적은 줄" 수(한 번씩): 아그리콜라 봉인 9·5·9, TI4 봉인 3·4·3, 스플렌더 봉인 1·1·0, TI4 개발 0·0·1, 나머지 0.
- 예전 판독기 정보(19회차 양식)로 만든 요청은 여전히 고치기 전 코드와 바이트까지 같다.
- 관련 시험 85개 통과(합치기 시험은 먼저 쓰고 3개 실패를 본 뒤 통과시켰다. 양식 시험은 구현과 함께 다시 썼다).
