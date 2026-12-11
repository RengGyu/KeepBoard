# 25회차: Gemini 판독기와 모델별 설정 고르기 (판독 전에 적음, 2026-12-12)

이 문서는 판독을 보내기 전에 쓰고 커밋한다. **판독 결과를 본 뒤에는 이 문서, 요청문, 정답, 채점기, 채점·고르기 스크립트를 고치지 않는다.** 고칠 것이 보이면 보고에만 적는다.
사용자 지시(2026-12-12): "Gemini 판독기를 설계·구현하고 모델별로 가장 잘 맞는 설정을 찾아 시험한다. 목적은 원가다." 유료 판독 최대 300회, 약 3달러, 재시도 0회. 기본 판독기는 바꾸지 않는다.

## 판독기 (코드)
- `server/ai/geminiBoxReader.ts`(어댑터), `server/ai/geminiProfiles.ts`(모델별 설정표), kind `gemini-box-observation-v1`. 설계와 고친 점: [DESIGN-GEMINI-READER.md](DESIGN-GEMINI-READER.md).
- 요청 문장·답 양식·해석은 기본 Claude 판독(v3: 상자 전용, 종류마다 필수 칸, 낱개 우선, 색·종류 값)의 코드를 그대로 부른다. Gemini 쪽이 바꾸는 것은 상자 문장 한 줄(`[ymin,xmin,ymax,xmax]` 0~1000), 스키마의 `$ref` 풀기, 설정값뿐이다. 사진은 Claude 판독기가 보내는 바이트 그대로이고 자르지 않는다. 게임·사진 하나에 맞춘 문장은 없다.
- 기준 설정의 요청은 24회차가 보낸 요청과 글자·설정·양식·사진까지 같다(`scripts/check-baseline.mts`: 60건 같음, 다름 0).

## 모델별 사실 (공식 문서 aistudio.google.com/docs/{models,thinking,pricing,media-resolution}, 2026-12-12 읽음)
| 모델 | 코드 | 생각 단계(기본) | 단가 입력/출력(100만 토큰) |
|---|---|---|---|
| gemini-3.8-flash | f38 | low·medium·high (medium) | 0.75 / 3.75, 2027-01-01부터 1.50 / 7.50 |
| gemini-3.5-flash-lite | l35 | minimal·low·medium·high (minimal) | 0.30 / 2.50 |
| gemini-3.1-flash-lite | l31 | minimal·low·medium·high (minimal) | 0.25 / 1.50 |
| gemini-2.5-flash-lite | l25 | 꺼짐·low·medium·high (꺼짐) | 0.10 / 0.40 |

- 출력 단가에는 생각 토큰이 들어간다. 네 모델 모두 Stable, 출력 한도 65,536토큰(우리 한도 32,768).
- 사진 조각별 해상도는 문서에 "Gemini 4 and Gemini 3 models"로 적혀 있다. HIGH 1,120토큰, ULTRA_HIGH 2,240토큰.
- 문서는 답 양식·생각·해상도를 Interactions API 기준으로만 설명한다. 우리는 24회차에 통한 `generateContent` 자리(`generationConfig.responseFormat`, `thinkingConfig.thinkingLevel`, `mediaResolution`)를 쓴다. 문서로 확인하지 못한 자리: 사진 조각의 `mediaResolution:{level}`, 2.5 Flash-Lite의 `responseMimeType`+`responseJsonSchema`와 `thinkingLevel`. 거절(400)되면 그 조건은 멈춘다.

## 조건 (`scripts/conditions.mts`)
기준(B)은 그 모델이 받는 가장 낮은 생각 단계, 해상도 HIGH, 압축 칸(`b`), 요청 하나다. 변형은 기준에서 한 칸만 바꾼다.

| 코드 | 모델 | 바꾼 칸 |
|---|---|---|
| f38-B | 3.8 Flash | 기준(생각 LOW). 24회차 답을 쓴다(보내지 않음) |
| f38-T | 3.8 Flash | 생각 MEDIUM |
| f38-R | 3.8 Flash | 해상도 ULTRA_HIGH |
| f38-N | 3.8 Flash | Gemini 기본 답 칸(`label`, `box_2d`) |
| f38-S | 3.8 Flash | 종류별로 나눠 묻기(종류마다 요청 하나, 사진은 전체) |
| l35-B | 3.5 Flash-Lite | 기준(생각 MINIMAL) |
| l35-T1·T2·T3 | 3.5 Flash-Lite | 생각 LOW·MEDIUM·HIGH |
| l35-N | 3.5 Flash-Lite | Gemini 기본 답 칸 |
| l31-B | 3.1 Flash-Lite | 기준(생각 MINIMAL). 24회차 답을 쓴다(보내지 않음) |
| l31-T1·T2·T3 | 3.1 Flash-Lite | 생각 LOW·MEDIUM·HIGH |
| l25-B | 2.5 Flash-Lite | 기준(생각 꺼짐, 양식 자리 `responseJsonSchema`) |
| l25-T | 2.5 Flash-Lite | 생각 HIGH |

- 모델마다 고른 까닭: 3.8 Flash는 24회차에 종류를 통째로 건너뛰고 작은 조각을 놓쳤다 → 생각, 종류별로 나눠 묻기, 해상도, 기본 답 칸을 본다. Flash-Lite 계열은 놓침과 종류 혼동이 컸다 → 생각 단계를 끝까지 올려 본다. 3.5 Flash-Lite는 새 모델이라 기본 답 칸도 본다. 2.5 Flash-Lite는 먼저 답 양식 자리를 바꿔 양식을 따르는지 본다.
- 종류별로 나눠 묻기는 요청 수가 종류 수만큼 든다(시범 27회). 요청 한도 때문에 3.8 Flash에서만 본다. Flash-Lite 계열에서는 보지 않는다(미검증으로 적는다).
- **두 번 읽어 합치기**는 따로 보내지 않는다. 모든 조건의 세 답에서 둘씩 묶은 세 짝(1+2, 1+3, 2+3)을 앱의 합치기 함수로 합쳐 본다(판독 0회). 비용은 두 배로 센다.
- 사진 자르기는 하지 않는다.

## 시범
- 사진: `twilight-imperium-4-3704115`(TI4 봉인), `agricola-9104426-large`(아그리콜라 개발). 조건마다 3회씩(한 조건 6답).
- 1단계(A): 위 표의 조건. 2단계(B): 모델마다 조합 하나(아래 규칙이 만들 때만), 코드 `<모델>-C`.
- 채점: `scripts/score.mts`(24·23회차 채점 스크립트의 복사본. 답 위치와 단가만 다름), 정답은 21회차 복사본, 채점기는 그대로.

### 고르는 규칙 (`scripts/select.mts`)
1. 조건의 점수는 시범 6답으로 잰다. **좋은 순서: 통과한 답 수(제자리 90% 이상, 틀린 표시 5% 이하)가 많은 것 → (제자리 수 − 틀린 표시 수)가 큰 것 → 틀린 표시가 적은 것.** 여기까지 같으면 사진 1장 비용이 싼 것, 그다음 한 번 읽기. 없는 답(실패·멈춤)은 통과가 아니고 제자리 0이다.
2. **조합(2단계)**: 한 모델에서 기준보다 좋은(비용은 빼고 1번의 앞 세 기준으로) 변형이 두 칸 이상이면, 칸마다 가장 좋은 변형 하나씩을 모두 합친 조건 하나를 시범한다. 생각 단계는 좋아진 단계 중 가장 좋은 것 하나만 넣는다. 한 칸 이하면 조합은 없다.
3. **모델별로 고르기**: 그 모델의 모든 조건(조합 포함)과 그 "두 번 읽어 합치기" 판(세 짝의 6답)을 1번 순서로 줄 세워 맨 위를 고른다.
4. 고른 설정의 시범 제자리 수가 0이면(쓸 수 있는 답이 없음) 그 모델은 전체 판독을 하지 않고 0장으로 적는다.

## 전체
- 고른 설정으로 20회차 개발 사진 10장을 3회씩. 시범에서 읽은 두 사진의 답은 그대로 쓴다. 고른 설정이 24회차 답을 쓰는 기준 조건이면 24회차의 30답을 쓰고 새로 보내지 않는다.
- 순서: 구역 사진 8장 먼저, 기록만 하는 2장(`space-base-9713898-large`, `twilight-imperium-4-3788023-large`) 마지막.

## 판정
- **사진 통과 = 세 답 각각 제자리 90% 이상, 틀린 표시 5% 이하.** 두 번 읽어 합치기를 고른 모델은 세 짝 각각으로 본다. 실패한 판독, 읽지 않은 답은 통과가 아니다.
- 구역 사진 8장으로 본다. "통과한 가장 싼 모델"은 8장을 모두 통과한 모델 중 사진 1장 비용(지금 가격)이 가장 싼 것이다. 없으면 "없음".
- 함께 적는 것: 사진 1장 비용(지금 가격, 2027년 가격)과 시간, 변형별 효과, 미달 사진의 원인, 23회차 Sonnet(8장)·Haiku(3장), 24회차 점수.
- 기본 판독기를 바꾸는 조건은 정하지 않는다.

## 한도와 멈춤
- 25회차 요청은 300회, 3.00달러에서 스크립트가 막는다(`round25/spend.json`: 요청 수와 그날 단가로 잰 값). 종류별 요청도 한 회로 센다.
- 요청마다 장부(`~/KeepBoard-private/round19/calls.json`, `round:25`, 조건, 모델, 설정 이름)에 먼저 적는다. 재시도 0회. 판독 전 누적 293회.
- **429·401·403**이면 그 조건을 멈춘다. 같은 오류가 다음 조건에서도 나오면 모두 멈추고 보고한다.
- **400(양식 거절), 양식 밖 답, 빈 답**이면 그 조건을 멈춘다. 남은 답은 없는 답이다. 그 밖의 실패(끊김, 시간 초과 등)는 실패한 답으로 적고 다음으로 간다.
- 예상 요청 수: 1단계 105, 2단계 많아야 33, 전체 많아야 159. 한도에 걸리면 전체 판독을 구역 사진부터 채우고, 읽지 못한 답은 통과가 아니라고 적는다.
- 키는 `KEEPBOARD_GEMINI_GAME_API_KEY_FILE` 경로만 넘긴다. 판독기가 요청 머리에만 쓰고, 스크립트는 출력하거나 저장하지 않는다.

## 미리 적는 한계
- 10장 모두 결과를 본 개발 사진이다. 시범 사진 2장은 전체 10장에 들어 있어, 고른 설정은 그 2장에 유리하다.
- 시범은 조건마다 6답뿐이라 모델 편차와 변형 효과가 섞인다.
- 요청문은 Claude에 맞춰 다듬은 것이다. Gemini용으로 문장을 고치지 않았다(상자 문장, 기본 답 칸 변형, 종류별 한 문장만 다르다).
- 정답은 AI가 그렸다.

## 판독 전 파일 SHA-256
| 파일 | SHA-256 |
|---|---|
| `scripts/conditions.mts` | `3df8dc141264bed3b30b0a2bccbe2cb6b64d4369e48e6816e9db496f19fb14eb` |
| `scripts/read.mts` | `de58aca7d6c6a6a97e30206ffd74ce12a67515c1686e8793f276ad0724d7d14e` |
| `scripts/run.sh` | `1f490a2e4414e5d56a0dcc5bf6b3b143e47c6d8387839513ddf5f6003a6ff66b` |
| `scripts/score.mts` | `6774c12a28ad82bdf6160426052bf3cc0c1d465cb87d83aa572b9b2fa9ffd3a9` |
| `scripts/select.mts` | `dce6825d07ac208e0c5ed43e94de7119442f82e08cbf8a6eb7ba6c91d7d976d7` |
| `scripts/check-baseline.mts` | `735c406d1d3995a1822c6432a861acfdc645fef4a5dd9428d16afbd3eb53774d` |
| `server/ai/geminiBoxReader.ts` | `9a27ad89cd6066e96e8d27bd6de49e1858274d171e89e144b4164e6268a37851` |
| `server/ai/geminiProfiles.ts` | `a836a35904250e04f7538c9e9deaeab9464e256a7b7244661dc1e7f38963b37b` |
| `tools/photo-map/pinScore.ts` | `3bfae12cf0f5c0cdb40373af4c1064fea755efed3db61a0bcb10ed52f5d4659f` |
| `server/ai/claudeListWire.ts` | `daa81c65a8578247a3a3944b0e9a6815e79bcdeb89d6a1a0daa46fe865d2b1cc` |
| `server/ai/claudeGameReader.ts` | `6fbadd051c5ad5f7688bba01d0d214e83594caec65650315d7c4a907e4f7556c` |
| `~/KeepBoard-private/round21/SEALS.json` | `b1aaa66d0258e77eccb68fda21811860b0a424074a8ab2d070be0a3398975171` |
