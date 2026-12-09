# 21회차 기록: 색·종류 값이 모두 버려지던 문제 (2026-12-06, 판독 0회)

브랜치 `round21/plain-values` (기준 `098b8b6` = `round20/list-contract`, 푸시 없음). 작업 공간 `KeepBoard-worktrees/round21-plain-values`.
20회차 브랜치는 고치지 않았다. 20회차의 남은 판독(24회)은 그 브랜치에서 고정된 파일 그대로 한다.
유료 판독 0회, 누적 요청 143회 그대로다. 측정은 모두 저장된 답을 다시 해석한 것이다.

## 무엇이 문제였나
- 요청문은 글자 속성 값을 JSON 글자(`"red"`)로 적으라고 한다. Sonnet은 따옴표 없이 적는다(`red`, `갈색`, `family member`).
- 20회차에 저장된 답 6개(D 5개, C 1개)의 속성 값 483개 중 따옴표를 붙인 값은 0개다. 해석기는 이 값을 모두 형식 오류(`format-invalid`)로 버렸다.
- 그래서 앱에서는 읽은 물건에 색과 종류가 하나도 붙지 않았다(TI4 사진 맵 목록의 색이 `?`). 19회차 기록 5번, 20회차 기록 7번에 적어만 두었던 문제다.

## 고친 것
- 판독기 정보에 `valueWire:'plain-text-v1'`을 넣었다(`shared/lightweightRecognition.ts`). 있을 때만 아래가 동작한다. **기본 판독기에는 켜지 않았다.**
- 해석(`server/ai/claudeGameReader.ts`의 `plainTextValues`): 글자 속성의 값이 JSON으로 읽히지 않으면 적힌 글자를 그대로 값으로 받는다. 이미 있던 `bareVisibleText`(Gemini 판독기가 쓰던 것)를 그대로 쓴다.
  - 건드리지 않는 것: 숫자 속성, 값 목록이 있는 속성, JSON으로 읽히는 값, 깨진 JSON이나 `null`·숫자처럼 보이는 값.
  - 요청은 한 글자도 바뀌지 않는다(시험으로 고정).
- 합치기: 색을 읽게 되면 두 답이 같은 물건을 `brown`과 `갈색`으로 적었을 때 "다른 색"으로 보아 둘 다 남는다. 그래서 `valueWire`가 있는 판독기는 색을 색 낱말로 견준다(`shared/colourWords.ts`의 `colourName`. `brown`·`갈색`·`dark brown`은 같은 색, 아는 낱말이 없으면 모르는 색). `shared/mergeReads.ts`는 고치지 않았다.
- 색 낱말 표는 채점기(`tools/photo-map/pinScore.ts`)에 있던 것을 `shared/colourWords.ts`로 옮겼다. 채점기는 같은 함수를 가져다 쓴다(동작 같음).
- `valueWire`가 없는 판독기(19회차, 20회차의 모든 변형)의 요청과 해석은 그대로다.

## 저장된 답으로 잰 것 (`score.mts <arm> --plainValues`, 결과 `~/KeepBoard-private/round21/scores/`)
색이 붙은 줄 수는 한 번 읽은 답 셋의 합이다. 끈 상태에서는 Sonnet 답 54개 모두 0줄이다.

| 답 | 사진 | 색이 붙은 줄 (켬) | 한 번 읽은 답의 점수 | 두 번 합친 값 |
|---|---|---|---|---|
| D | 아그리콜라 봉인 | 139/171 | 그대로 | 인정·틀린 표시 그대로, 표시 무게만 +2~4 |
| D | TI4 봉인 | 56/84 | 그대로 | 그대로 |
| C | 아그리콜라 봉인 | 87/119 | 그대로 | 1+3, 2+3: 틀린 표시 0 → 3 |
| C | TI4 봉인 | 66/108 | 그대로 | 표시 무게만 +2 |
| 기준선(19회차 양식) | 10장 | 586/907 | 사그라다 개발 1장만 19 → 16 (아래) | 아그리콜라 봉인 1+2: 틀린 표시 0 → 1. 나머지는 인정·틀린 표시 그대로(표시 무게만 +1~2) |

- **한 번 읽은 답은 9장에서 숫자가 하나도 바뀌지 않는다.** 색을 읽어도 정답 색과 어긋나 인정이 취소된 줄이 없다는 뜻이다(채점기는 색이 다르면 인정하지 않는다).
- **사그라다 개발 사진(`sagrada-9690360-large`)만 19/19 → 16/19가 된다.** 빨간 주사위 3개를 세 번 모두 `orange`로 적었다. 사그라다에는 주황 주사위가 없다. 채점기의 이웃 색 표는 "정답이 주황일 때 빨강을 받아 준다"만 있고 그 반대가 없다. 위치와 눈금은 맞다. 채점기는 고치지 않았다(사람이 정할 일).
- **두 번 합친 값은 조금 나빠진다.** 두 답이 같은 자리의 물건을 서로 다른 색 낱말로 적으면 합치기 규칙("색이 다르면 다른 물건")대로 둘 다 남는다. 지금까지는 색이 안 읽혀서 드러나지 않던 것이다. 한 번 읽기(D)에는 영향이 없다.
- 스페이스 베이스는 색이 붙은 줄이 적다(18/134). 카드에는 색 속성이 없다.

## 기본 판독기에 켜지 않은 까닭
1. 20회차가 기본 판독기를 정하는 중이다(D 한 번 읽기 대 19회차 양식 두 번 합치기). 판정 전에 기본값을 또 바꾸지 않는다.
2. 19회차 양식(두 번 합치기)에 켜면 합친 값이 위처럼 조금 나빠진다. D(한 번 읽기)에 켜면 나빠지는 것이 없다.

## 다음에 정할 것
1. 20회차 판정 뒤: D가 기본이 되면 `valueWire`를 함께 켠다(한 번 읽은 답 점수는 그대로, 색·종류가 붙는다). 19회차 양식이 남으면 합치기의 색 규칙(같은 자리·다른 색 낱말)을 먼저 정한다.
2. ~~채점기의 이웃 색~~ → 아래 "사용자 결정"에서 정했다.
3. 핀 그림에 색을 입히는 것은 화면 작업이다(`ui/overhaul-v2` 쪽). 이번에는 값만 살렸다.

## 20회차 남은 판독 점검 (판독 0회, `round20/list-contract`에서 `read.mts d <사진> 1 … --dry`)
- 남은 8장 모두 요청 직전 단계까지 통과했다(정답·사진 SHA 일치, 양식 `by-kind-single-v1`, effort `xhigh`).
- 이번 차례 한도 32회 중 6회 사용, 남은 24회를 보낼 수 있다. 예상 비용 약 2.1달러(판독 한 번 약 0.087달러).
- 실행: `KEEPBOARD_ANTHROPIC_API_KEY_FILE=… docs/goal-twentieth/scripts/run.sh d "<목적>" <사진 8장>` 뒤 `score.mts d --baseline=…`.

## 확인
- 새 시험 `tests/claude-plain-values.test.ts` 7개(먼저 쓰고 실패를 본 뒤 통과시켰다). 관련 시험 7개 파일 96개 통과.

## 마감 확인 (2026-12-06)
- 전체 `npm test`: 2,144개 중 통과 2,143, 실패 0, 건너뜀 1(약 13.5분). `npm run build`: 통과.
- 20회차 브랜치(`round20/list-contract`)는 변경 없음(`git status` 깨끗함). 20회차 점수 파일도 그대로다(`pilot3-d.json` SHA-256 `841cb129…`).

## 사용자 결정 (2026-12-07)과 반영 (판독 0회)
1. **아그리콜라 울타리는 칸의 한 변이 1개다.**
   - 21회차 정답 복사본(`~/KeepBoard-private/round21/truth/`, 봉인 기록 `round21/SEALS.json` SHA-256 `5cd3e8ec…`)을 만들었다. `agricola-9315170`만 바뀐다(truthSHA `4bae79b8…`): optional이던 가로대 18개(o10~o27)를 둘씩 묶어 필수 울타리 9개(f1~f9)로 바꿨다. 필수 정답 30 → 39. 묶는 짝은 내가 사진을 보고 정했다(판독 결과는 열지 않았다).
   - 개발 사진(`agricola-9104426-large`)은 나무 막대 하나가 한 변이라 그대로다. 20회차 정답은 건드리지 않았다.
   - 저장된 D 답을 이 정답으로 재면(`score.mts d --truthRoot=~/KeepBoard-private/round21`) 한 번 읽은 답 **38/39 · 39/39 · 36/39, 틀린 표시 0, 셋 다 통과**다. 울타리·외양간은 10 · 11 · 10 /11.
   - 남은 것: D는 가로대마다 한 줄씩 적어 울타리 줄이 13~17줄이다(정답 9). 자리는 맞지만 화면에 보이는 개수가 두 배 가까이 된다. "한 변 = 1개"를 요청에 알려 주는 것은 새 변형이라 판독이 필요하다.
2. **잔액 오류로 끊긴 1회(TI4 봉인 D 3회차)는 한 번 다시 읽는다.** 20회차 규칙 문서에 "보정 3"으로 적었다(`round20/list-contract` 커밋 `38d5155`, 코드는 그대로).
3. **채점기는 빨강 정답에 주황을 받아 준다.** `tools/photo-map/pinScore.ts`의 이웃 색에 `red → orange`를 넣었다(시험 먼저). 저장 답 54개를 다시 재면 바뀌는 것은 색을 켠 기준선의 사그라다 개발 사진뿐이다(16 → 19/19). 색을 끈 값은 하나도 바뀌지 않는다.
   - 이제 **색을 켜도 한 번 읽은 답의 점수는 10장 모두 끈 것과 같다**(`scores/baseline-near-plain.json` 대 `baseline-asis.json`).
   - 이 채점기 변경은 21회차 브랜치에만 있다. 20회차 판정은 20회차 브랜치의 고정된 채점기로 한다.

## 마감 확인 2 (2026-12-07)
- 관련 시험: `pin-score` 25개, `claude-plain-values` 7개 통과. 
- 전체 `npm test`: 2,145개 중 통과 2,144, 실패 0, 건너뜀 1. `npm run build`: 통과.

## 2026-12-09 21회차 본 판독 전: 약속 2개와 스플렌더 더미 표시 (판독 0회, 누적 168회)
규칙: [PREREG.md](PREREG.md). 20회차 결과(`round20/list-contract` 커밋 `7306a42`, D: G1·G2 통과, G3·G4 미달)를 보고 사용자가 정했다.
- 새 양식 `by-kind-single-v2`(셀 수 없는 더미 1개, 울타리 한 변 1개). 시험 먼저 추가(`tests/claude-list-wire.test.ts`), 관련 시험 7개 파일 98개 통과, `tsc --noEmit` 통과.
- 예전 양식의 요청 본문 20개(아그리콜라·사그라다·스페이스 베이스·스플렌더·TI4 × 평평한·`by-kind-v2`·`by-kind-count-v1`·`by-kind-single-v1`)가 바꾸기 전과 같다(`scripts/request-hashes.mts` 출력 파일 비교 `cmp` 일치). v2 해시: 아그리콜라 `c1c075f8…`, 사그라다 `19b154d9…`, 스페이스 베이스 `29603ead…`, 스플렌더 `4a0db411…`, TI4 `9b468d9f…`.
- 21회차 정답 복사본: 스플렌더 개발 사진의 더미 4개(g29·g34·g35·g36)에 `group:true`.
- 스크립트: `scripts/read.mts`·`run.sh`(20회차 복사본, 양식 v2·정답 round21·한도 10회), `scripts/check.mts`(성공 기준), `score.mts`에 `d21`과 `--rows`.
- 세 사진 모두 `read.mts d <사진> 1 … --dry`가 요청 직전 단계까지 통과했다.

| 파일 | SHA-256 |
|---|---|
| `docs/goal-twenty-first/PREREG.md` | `872093f63af932018bee06f84c5dd7e0166d526f2bf3447662dab9a6557d8671` |
| `server/ai/claudeListWire.ts` | `d21b1f7f14b6c62d0d5aeed4684260ee98658f6b78ae25c9ee28d83a51aba041` |
| `shared/lightweightRecognition.ts` | `ed5da8715bf8c3a0188fed16398e7d442ce59c3641cac84d9a4bd8f5851506a8` |
| `tools/photo-map/pinScore.ts` | `3bfae12cf0f5c0cdb40373af4c1064fea755efed3db61a0bcb10ed52f5d4659f` |
| `docs/goal-twentieth/scripts/score.mts` | `77a701109c39768941a8d3b3b3933e597580a073f922a84f1dbe1252d48dec53` |
| `docs/goal-twenty-first/scripts/read.mts` | `dd7ddd970687f82c137fcc37c5ce1fcc0d4b98e451bbb29fd34d37b7b6ee8c6d` |
| `docs/goal-twenty-first/scripts/run.sh` | `5e75a24e112cb71ba34783610a4c482b2272cc09396920a204b169d1ef32a9b6` |
| `docs/goal-twenty-first/scripts/check.mts` | `8baef246ca4349362a2da40eab0d028bac97a58c4c76afa73047d1f39a03b2ba` |
| `~/KeepBoard-private/round21/SEALS.json` | `b1aaa66d0258e77eccb68fda21811860b0a424074a8ab2d070be0a3398975171` |
| `~/KeepBoard-private/round21/truth/splendor-duel-9761570-large.truth.json` | `6fc16466123887c893ac03bedce37088846200bcd688cc93376b13b24aaa1222` |
| `~/KeepBoard-private/round21/truth/agricola-9315170.truth.json` | `4bae79b8bf539bf5c71d34b40a2d61bb72aa9bd546d64054aa6bfc0c47af554d` |
| `~/KeepBoard-private/round21/truth/sagrada-user20190811.truth.json` | `5f4d9853ac1d9ee7a348feca34b15a9778c89053f8603b8c1618b3ab5fb94485` |

## 21회차 판독 (2026-12-09, 규칙 커밋 `00c751a` 뒤)
건너뜀 · 개수 없는 묶음 · 양식 위반은 판독 스크립트가 적은 값이다.

| 장부 번호 | 사진 | 회 | 결과 | 입력 토큰 | 생각 토큰 | 출력 토큰 | 줄 수 | 시간 | 건너뜀 · 묶음 · 위반 |
|---|---|---|---|---|---|---|---|---|---|
| 169 | splendor-duel-9761570-large | 1 | 완료 | 4,849 | 8,640 | 11,516 | 44 (cards 16, privileges 3, tokens 25) | 87.6초 | 0 · 0 · 0 |
| 170 | splendor-duel-9761570-large | 2 | 완료 | 4,849 | 6,315 | 9,170 | 45 (cards 17, privileges 3, tokens 25) | 69.9초 | 0 · 0 · 0 |
| 171 | splendor-duel-9761570-large | 3 | 완료 | 4,849 | 8,645 | 11,543 | 45 (cards 17, privileges 3, tokens 25) | 87.5초 | 0 · 0 · 0 |
| 172 | agricola-9315170 | 1 | 완료 | 4,623 | 3,296 | 6,767 | 49 (cards 3, farm 9, goods 20, people 17) | 46.6초 | 0 · 0 · 0 |
| 173 | agricola-9315170 | 2 | 완료 | 4,623 | 4,614 | 8,412 | 54 (cards 3, farm 9, goods 21, people 21) | 58.9초 | 0 · 0 · 0 |
| 174 | agricola-9315170 | 3 | 완료 | 4,623 | 5,156 | 9,038 | 55 (cards 3, farm 10, goods 21, people 21) | 62.1초 | 0 · 0 · 0 |
| 175 | sagrada-user20190811 | 1 | 완료 | 6,127 | 5,398 | 7,613 | 33 (cards 6, dice 19, tokens 4, windows 4) | 70.2초 | 0 · 0 · 0 |
| 176 | sagrada-user20190811 | 2 | 완료 | 6,127 | 6,930 | 9,196 | 34 (cards 6, dice 19, tokens 4, windows 5) | 80.5초 | 0 · 0 · 0 |
| 177 | sagrada-user20190811 | 3 | 완료 | 6,127 | 7,402 | 10,371 | 42 (cards 8, dice 20, tokens 10, windows 4) | 88.2초 | 0 · 0 · 0 |
