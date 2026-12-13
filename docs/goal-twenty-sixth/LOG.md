# 26회차 기록: Flash에 맞춘 판독 (2026-12-13)

규칙: [PREREG.md](PREREG.md). 설계: [HANDOFF-FLASH-FIT.md](HANDOFF-FLASH-FIT.md).

## 0단계: 구현과 규칙 (유료 판독 0회)
- 시작 전: 25회차 미커밋 변경 2개를 사용자 확인 뒤 커밋(`d30ef29`).
- 코드: `server/ai/geminiProfiles.ts`(`listForm`, `kindHints`), `server/ai/geminiBoxReader.ts`(평평한 양식 요청·해석, 생김새 문장), `shared/lightweightRecognition.ts`(판독기 정보에 선택 칸 둘), `gamepacks/kind-looks.json`(생김새 19개).
- 시험 `tests/gemini-box-reader.test.ts` 12개 통과(새 4개: 평평한 요청과 해시 고정, 생김새는 Gemini에만, `rows`→`kinds` 왕복과 틀린 종류 코드 실패, 판독기 정보 왕복과 예전 요청 해시).
- 예전 요청 불변: 기준 설정 요청의 해시 `697f05b5…`가 HEAD(`d30ef29`) 코드로 낸 값과 같다.
- `--dry`: F1 두 장 모두 요청 1회, ULTRA_HIGH, 답 `v,rows`, 마지막 문장이 훑기 지시. F1s(TI4)도 요청을 만든다.
- 25회차 답을 26회차 코드로 다시 잼: f38-S2·f38-R 점수가 저장된 것과 같다(`rowList` 빼고 같음).
- 틀린 유형(25회차 답, 참고): f38-R 6답 칸 비움 27·종류 혼동 7·작은 것/가장자리 20·그 밖 5. f38-S2 4답 4·3·12·0.
- 전체 `npm test`: 2,188개 중 통과 2,187, 실패 0, 건너뜀 1. `npm run build`: 첫 실행은 새 시험 한 줄의 타입 검사(`text` 가능한 undefined)로 실패, `!` 하나를 붙여 고친 뒤 `tsc --noEmit`·이 시험 파일 12개·`npm run build` 통과(전체 시험은 고치기 전 실행분이며, 고친 것은 타입 표시뿐이다).
- 규칙·코드 커밋 `7368d14`, `PREREG.md` SHA-256 `883b7ca39e10579c6877d0a0f8e9256f82d95da8a313d2eaae1427c50e5eaf50`. 이 뒤에 판독을 보낸다.
