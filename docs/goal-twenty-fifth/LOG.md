# 25회차 기록: Gemini 판독기와 모델별 설정 고르기 (2026-12-12)

규칙: [PREREG.md](PREREG.md). 설계와 고친 점: [DESIGN-GEMINI-READER.md](DESIGN-GEMINI-READER.md).

## 판독 전 (판독 0회, 누적 293회)
- 코드: `server/ai/geminiProfiles.ts`, `server/ai/geminiBoxReader.ts`, `shared/lightweightRecognition.ts`(`GeminiBoxReaderIdentity`), `server/ai/hostedReader.ts`(분기), `tests/gemini-box-reader.test.ts`(8개). 기본 판독기(`CLAUDE_IDENTITY`)는 그대로다.
- 관련 시험 4개 파일 55개 통과(Gemini 8, Claude 판독 47), `tsc --noEmit` 통과.
- `scripts/check-baseline.mts`: 3.1 Flash-Lite·3.8 Flash의 기준 요청이 24회차 요청 60건과 모두 같다.
- `scripts/score.mts f38-B`: 24회차 답을 다시 재면 24회차 점수와 같다(답 30개의 점수 칸 모두 같음).
- 조건 8개를 `read.mts … --dry`로 요청을 만드는 데까지 확인했다(보내지 않음).
- 규칙 문서와 코드 커밋 `4e905d0`, `PREREG.md` SHA-256 `2f267b84f76e9a0212d63f86dc5ffa00d28339967da58ab634367b20ed3dce7e`. 이 뒤에 판독을 보냈다.
