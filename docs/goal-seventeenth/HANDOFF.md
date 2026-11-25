# KeepBoard 17회차 인계 (새 세션 시작점)

작성 2026-11-25. 앞 세션 감독: Claude.

## 어디서 일하나

- **작업 공간:** `/Users/jeonggyuju/Project_folder/KeepBoard-worktrees/round16-automation`
  - 브랜치 `round16/automation`, 시작 커밋은 `git log -1`로 확인한다(인계 시점 `fc19a3d` 다음 커밋).
  - 본 저장소(`/Users/jeonggyuju/Project_folder/KeepBoard`)에는 아직 합치지 않는다. 사용자가 확실해질 때까지 이 작업 공간에서만 작업한다.
  - `node_modules`는 이 작업 공간 전용이다(`npm ci` 후 `@anthropic-ai/sdk` 추가). 본 저장소와 공유하지 않는다.
- **먼저 읽기:** 이 문서 → `AGENTS.md`(Claude 전용 규칙) → `PROJECT_CONTEXT.md` 맨 위 절 → [16회차 결과](../goal-sixteenth/RESULTS.md) → [남은 영역 조사](../goal-sixteenth/UNRESOLVED-36.md).

## 사용자 결정 (2026-11-25)

- 개발은 Claude만 쓴다(Codex·Paseo 사용 안 함).
- 앱 사진 판독은 12월 1일부터 Claude API(Sonnet)로 한다. **실판독은 필요한 만큼만, 우선 6회 승인.** 누적 판독은 128회(전부 Terra)이고, Claude 판독은 0회다.
- 본 저장소 병합은 아직 하지 않는다.

## 할 일

### 1. Claude 실판독 6회 (12월 1일 이후)

목표: 15회차 봉인 사진 6장을 Claude로 읽어 Terra 결과와 비교한다. Terra를 16회차 코드로 재생한 결과는 정답 100/103, 오배치 0이다.

1. 사용자가 `~/KeepBoard-secrets/anthropic.key`(또는 다른 경로)를 둔다. 키 내용은 읽거나 출력하지 않는다.
2. 인증만 먼저 확인한다(판독 아님). `docs/goal-fifteenth/scripts/auth15.mts`를 Anthropic용으로 바꿔 `GET /v1/models`를 1회 호출한다.
3. 판독 6회:
   ```sh
   cd /Users/jeonggyuju/Project_folder/KeepBoard-worktrees/round16-automation
   for o in 1 2 3 4 5 6; do
     KEEPBOARD_ANTHROPIC_API_KEY_FILE=$HOME/KeepBoard-secrets/anthropic.key KEEPBOARD_PAID_CAP=6 \
       npx tsx docs/goal-sixteenth/scripts/read-claude.mts claude $o
   done
   ```
   - 결과는 `~/KeepBoard-private/round17/reads/claude/<game-id>/`에 저장되고, 장부는 `~/KeepBoard-private/round17/calls.json`이다. 재시도는 0이다.
   - 실패해도 다시 읽지 않는다. 실패한 사진은 "판독 실패"로 센다.
4. 재생과 채점:
   - 재생 스크립트를 새로 만든다. `~/KeepBoard-private/round16/proxy/replay-proxy.mts`를 바탕으로, 저장된 `native.sse`를 그대로 SSE 응답으로 돌려준다.
   - 채점은 `docs/goal-fifteenth/grade.py`와 `~/KeepBoard-private/goal-fifteenth/SEALS.json`으로 한다(A=Terra 재생, B=Claude).
5. **보고:** 정답·오배치·보류·질문 수를 적는다. 버전당 1회라 실행 편차가 섞인다는 점은 맨 위에 쓴다.
   - 실제 API가 구조화 출력 스키마를 거부하면(HTTP 400) 그 오류 본문을 기록하고 멈춘다.
   - 스키마 조정은 `server/ai/claudeGameReader.ts`의 `anthropicSchema`에서 하고, 고친 뒤 남은 횟수 안에서만 다시 읽는다.

### 2. 자산 수정 (무료, 사용자 승인 전 준비만)

**공통:** 자산은 `public/game-art/real-boards/<game>/board.json`이고, 공간 정의는 `tools/lightweight-recognition/generate-spatial-definitions.mts`로 다시 만든다. 고정 SHA 시험이 바뀌면 "자산 변경분만 달라졌는지"를 확인한 뒤 갱신한다. 실물 순서는 BGG 공개 사진으로 먼저 확인한다(근거는 `~/KeepBoard-private/round16/research/groupC/`).

- **아그리콜라 행동판 5구역** (`base-actions`, `two-player-action-tile`, `three-four-action-tile`, `three-player-extension`, `four-player-extension`)
  1. 실물 확인: 영문 개정판 중앙판 기본 행동칸은 왼쪽 세로 두 줄이다. 왼줄 6칸은 위부터 Farm Expansion·Meeting Place·Grain Seeds·Farmland·Lessons·Day Laborer, 오른줄 4칸은 Forest·Clay Pit·Reed Bank·Fishing이다. 3인 확장은 위부터 Grove·Resource Market·Hollow·Lessons, 4인 확장은 Copse·Grove·Resource Market·Hollow·Lessons·Traveling Players다. 사진 2~3장으로 순서를 다시 확인한다.
  2. 슬롯 ID를 칸 이름 키로 바꾼다(예: `agricola-action-farm-expansion`). 좌표도 실물 배치로 다시 그린다. 공간 정의는 `named-enumeration`(인쇄된 이름으로 주소)이 되게 한다. 그러면 방향 문장이 필요 없다.
  3. 예전 주소(`agricola-base-actions-r1-c1` 등)로 저장된 기록이 있으면 새 ID로 옮기는 대응표를 둔다. 아이콘 순서 기준이며, 개발 응답 131건에는 아그리콜라가 없다.
  4. 용량 정책 `gamepacks/policies/slot-capacity-layers.json`의 `base-actions` 항목은 새 구역 ID에 맞춘다.
- **7 원더스 듀얼 카드 구조** (`board.json` 시대 I, `variants/board-age-2.json`, `variants/board-age-3.json`)
  1. 실물: 아래 줄 카드가 위 줄 카드 위에 얹힌다(맨 아래 줄만 처음부터 가져갈 수 있음). 지금 `coverRelations`는 세 시대 모두 r1이 r2를 덮는 반대 방향이다.
  2. 세 파일의 `coveringSlotId`↔`coveredSlotId`를 맞바꾼다. 시대 III 4번째 줄 두 장의 x를 규칙서 p.20처럼 4장 줄의 1-2 사이·3-4 사이(약 201, 369)로 고친다. 시대 III 실제 배치 사진 3~5장으로 먼저 확인한다.
  3. 지금은 `coverRelations`를 읽는 코드가 없어 화면 영향은 없다. 수정 후 "아래 줄이 위 줄을 덮는다"는 시험을 추가한다.
  4. 시대 III 방향 문장(`UNRESOLVED-36.md`의 초안: 얹힌 2장 줄이 r7, 깔린 2장 줄이 r1)을 정책에 넣는다.

### 3. 추가 확인 (무료)

- **에이피어리 `explore-grid`:** 실물 4~5인 면 사진 한 장으로 "점수 띠 아래, 빈 출발 모서리 오른쪽 아래"를 확인한 뒤 문장을 넣는다.
- **아크로폴리스 공사장 3구역:** 실제 테이블 사진 5~10장에서 뽑기 더미가 줄 끝에 놓이는지 본다. 근거가 약하면 그대로 둔다.

## 지켜야 할 것

- **키 파일:** `~/KeepBoard-secrets/*.key`는 열거나 출력하지 않는다. 환경변수 경로로만 넘긴다.
- **유료 판독:** 승인 횟수(6회)를 넘기지 않는다. 재시도 0이다.
- **삭제·푸시·본 저장소 병합:** 사용자 요청이 있을 때만 한다.
- **마감 검증:** 작업 공간에서 전체 `npm test`와 `npm run build`를 실행한다. 인계 시점에는 2,019/2,020 통과, 실패 0, Chrome 필요 1건 건너뜀.
- **`docs/` 커밋:** `git add -f`가 필요하다.
- **GateGuard 훅:** 첫 Bash와 파일 편집 전에 "요청 한 문장·명령 목적" 같은 사실 제시를 요구한다.

## 근거 위치 (비공개)

| 경로 | 내용 |
|---|---|
| `~/KeepBoard-private/goal-fifteenth/` | 봉인 사진·`SEALS.json`·Terra 유료 응답 |
| `~/KeepBoard-private/round16/` | 대리 판독, 15회차 응답 재생 점수, 개발 회귀, 시험 로그 |
| `~/KeepBoard-private/round16/research/` | 남은 영역 조사(규칙서 페이지, BGG 사진) |
