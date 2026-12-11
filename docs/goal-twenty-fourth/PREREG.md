# 24회차: Gemini 저가 모델 3개로 사진 판독 (판독 전에 적음, 2026-12-11)

이 문서는 판독을 보내기 전에 쓰고 커밋한다. **판독 결과를 본 뒤에는 이 문서, 요청문, 정답, 채점기, 채점 스크립트를 고치지 않는다.** 고칠 것이 보이면 보고에만 적는다.
사용자 지시(2026-12-11): "Gemini 저가 모델로 사진 판독을 시험한다. 목적은 원가다(지금 Sonnet은 사진 1장 약 0.10달러)." 유료 판독 최대 90회, 재시도 0회. 기본 판독기는 바꾸지 않는다(시험용 경로만).

## 모델과 설정
| 코드 | 모델 | 생각 | 단가(100만 토큰, 입력/출력) |
|---|---|---|---|
| l25 | `gemini-2.5-flash-lite` | 보내지 않음(기본값 꺼짐) | 0.10 / 0.40 |
| l31 | `gemini-3.1-flash-lite` | `thinkingLevel: MINIMAL` | 0.25 / 1.50 |
| f38 | `gemini-3.8-flash` | `thinkingLevel: LOW` | 0.75 / 3.75 |

- 생각 단계 근거(공식 문서 Thinking 표, 2026-12-11 읽음): 2.5 Flash-Lite 기본값 "Off"(단계 low·medium·high), 3.1 Flash-Lite "minimal, low, medium, high", 3.8 Flash "low, medium, high"(minimal은 "Not supported on … gemini-3.8-flash"). 2.5 Flash-Lite는 켜는 값을 보내지 않아 꺼진 상태로 둔다.
- 단가: 3.8 Flash는 가격표 원문("$0.75 through December 31, 2026", 출력 "including thinking tokens" "$3.75"). 2.5·3.1 Flash-Lite는 문서 요약에서 읽은 값이라 원문 확인 전이다. 생각 토큰은 출력에 들어간다.
- 공통: `mediaResolution: MEDIA_RESOLUTION_HIGH`, `maxOutputTokens: 32768`(앱의 Gemini 판독기와 같은 값), `candidateCount: 1`, 답 양식 json_schema(앱의 Gemini 판독기와 같은 자리 `generationConfig.responseFormat`), 요청 시간 한도 285초. 문서 주소는 `aistudio.google.com/docs/{models,thinking,pricing,media-resolution,image-understanding,structured-output}`(ai.google.dev에서 옮겨짐).

## 요청 (시험용 경로 `scripts/read.mts`)
- 앱의 코드로 기본 판독 요청(v3: 상자 전용, 종류마다 필수 칸, 낱개 우선, 색·종류 값)을 만든 뒤 Gemini로 보낸다. 바꾸는 것은 셋뿐이다.
  1. 상자 문장: 픽셀 문장 대신 Gemini 기본 형식 "Box each whole object as b:[ymin,xmin,ymax,xmax] in coordinates 0..1000 with ymin<ymax and xmin<xmax, or b:[] when uncertain." 이 문장은 앱의 옛 요청문에 있던 문장이다. 그 밖의 글자는 그대로다.
  2. 답 양식: 기본 판독의 json_schema에서 `$ref` 한 개를 그 자리에 풀어 쓴다(뜻은 같다).
  3. 사진: Claude 판독기가 보내는 사진 바이트 그대로(방향만 세우고, 자르지 않음), 사진이 먼저, 글이 다음.
- 게임·사진 하나에 맞춘 문장은 없다. 자르지 않는다.
- 답의 상자 `[ymin,xmin,ymax,xmax]`(0~1000)를 Claude 해석기가 받는 픽셀 상자로 바꾼 뒤 앱의 Claude 해석기로 줄을 만든다. 해석기가 같은 식으로 되돌리므로 상자는 그대로다(`scripts/check-boxes.mts`로 판독 0회 확인: [100,200,300,400] → x 0.2, y 0.1, 폭·높이 0.2). Gemini 원래 답은 `gemini.json`으로 남긴다.
- 앱 판독기(`server/ai/geminiGameReader.ts`, `CLAUDE_IDENTITY`)는 바꾸지 않는다.

## 시범 (6회)
- 모델마다 `twilight-imperium-4-3704115`(TI4 봉인)과 `agricola-9315170`(아그리콜라 봉인)을 1회씩.
- 양식 거절(HTTP 400)이나 빈 답(줄 0개, 글 없음)이 나오면 그 모델은 멈추고 원인을 적는다. 시범 중 다른 실패도 그 모델을 멈춘다.
- 시범 답은 그 사진의 1회차로 쓴다.

## 전체 (최대 90회)
- 시범을 통과한 모델마다 20회차 개발 사진 10장을 3회씩. 구역 사진 8장을 먼저, 기록만 하는 2장을 마지막에.
- 세 모델은 동시에 돌린다(모델마다 한 번에 하나). 장부는 잠금을 걸고 적는다.
- 전체 중 400·빈 답이 나오면 그 모델을 멈춘다. 그 밖의 실패는 실패한 답으로 적고 다음으로 간다.
- **HTTP 429(한도)나 401·403(계정)이 나오면 모두 멈추고 보고한다.**

## 정답·채점·판정
- 정답은 21회차 복사본(`~/KeepBoard-private/round21/truth/`, 봉인 `round21/SEALS.json`) 그대로.
- 채점은 23회차 채점 스크립트의 복사본(`scripts/score.mts`)이다. 답의 위치, 판독기 확인, 단가만 다르다. 채점기(`tools/photo-map/pinScore.ts`)는 그대로다.
- **사진 통과 = 세 답 각각 제자리 90% 이상, 틀린 표시 5% 이하.** 실패한 판독과 빈 답은 통과가 아니다. 멈춘 모델의 읽지 않은 답도 통과가 아니다.
- 구역 사진 8장으로 본다. `twilight-imperium-4-3788023-large`와 `space-base-9713898-large`는 기록만 한다.
- 23회차 Sonnet(저장 답)·Haiku 점수(`round23/scores/s23.json`, `h23.json`)를 나란히 적는다(판독 0회). 23회차 결과: 구역 사진 8장 중 Sonnet 8, Haiku 3.
- 틀린 곳은 원인을 한 줄씩 적는다(빈 답 / 묶어 적음 / 종류 다름 / 놓침 / 없는 물건).
- 이번 회차는 통과 장 수와 "통과한 가장 싼 모델"만 낸다. 기본 판독기를 바꾸는 조건은 정하지 않는다.

## 장부와 키
- 요청마다 장부(`~/KeepBoard-private/round19/calls.json`, `round:24`, `turn:1`, 모델 이름)에 먼저 적는다. 23회차 요청이 90회를 넘으면 스크립트가 막는다. 판독 전 누적 232회.
- 키는 `KEEPBOARD_GEMINI_GAME_API_KEY_FILE` 경로만 넘긴다. 스크립트는 앱의 Gemini 판독기와 같은 방식(`extractGeminiKey`)으로 읽어 요청 머리에만 쓰고, 출력하거나 파일에 적지 않는다.

## 미리 적는 한계
- 10장 모두 결과를 본 개발 사진이다. 요청문은 Claude에게 맞춰 다듬은 것이라 Gemini에게 유리하지 않을 수 있다.
- Gemini는 effort를 받지 않는다. 생각 단계는 모델마다 다르다(가장 낮은 값).
- 23회차 Sonnet 답은 v1·v2 양식이다.
- 정답은 AI가 그렸다.

## 판독 전 파일 SHA-256
| 파일 | SHA-256 |
|---|---|
| `scripts/read.mts` | `170e58e9d7ce610c41b667678577091076d3a5b6a0d3da0dd72c36b7e6d01dc1` |
| `scripts/run.sh` | `6a081a09c7ae8ae2c2fec4da521835b8b08f1a463995d191a2b60d7efc95eee7` |
| `scripts/score.mts` | `8564d455fd520b9e3252c2ce5e6a15c7df98be5d699cfe39c1bee155c3559c6c` |
| `scripts/check-boxes.mts` | `1226b3eea0f7d1a38705263eafa40ac610f6d56e8f440c9e0e60bc7c6d8b7550` |
| `tools/photo-map/pinScore.ts` | `3bfae12cf0f5c0cdb40373af4c1064fea755efed3db61a0bcb10ed52f5d4659f` |
| `server/ai/claudeListWire.ts` | `daa81c65a8578247a3a3944b0e9a6815e79bcdeb89d6a1a0daa46fe865d2b1cc` |
| `server/ai/claudeGameReader.ts` | `6fbadd051c5ad5f7688bba01d0d214e83594caec65650315d7c4a907e4f7556c` |
| `server/ai/claudePixelBoxes.ts` | `c8669b52469080bfba5fecefb19fc5e66d3d696d81a372787d03e952edfa3d5e` |
| `~/KeepBoard-private/round21/SEALS.json` | `b1aaa66d0258e77eccb68fda21811860b0a424074a8ab2d070be0a3398975171` |
| `~/KeepBoard-private/round23/scores/h23.json` | `6eaae918458974ced2da5a86afaa0f8a661d86345b5175dcea65daed326e2f59` |
| `~/KeepBoard-private/round23/scores/s23.json` | `08f8cad8247484c073a8093b867cd880f40437c3482a4275eb94025769b04026` |
