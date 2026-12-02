# 트와일라잇 임페리움 4부터: "찍고 끝 → 맵으로 되돌리기" 구현 계획

## Context
수요 조사(`docs/goal-eighteenth/NEEDS.md`)와 사용자 인터뷰로 방향을 다시 잡았다.
- 사람들은 멈출 때 폰 사진을 찍는다. 문제는 되돌리기가 느리다는 것이다.
- 사용자 결정은 다음과 같다.
  - 대상: 긴 전략 게임 마니아, 첫 게임은 TI4.
  - 맵: 사진을 펴서 만든 대략 위치 맵이 주인공.
  - 범위: 숨은 정보는 다루지 않는다.
  - 저장: 여러 장 차례로 찍고 바로 끝.
  - 되돌리기: 확대 맵 + 옆 숫자 목록, 원사진은 탭 한 번.
  - 정정: 맵에서 탭해서 고치기.
  - 정리 안내 글은 주인공이 아니다.
- TI4는 칸 자산이 없어(19개 영역 모두 slots 0) 자산 오류 위험이 없다. 은하를 판마다 새로 짜는 게임이라 고정 칸보다 "사진에서 육각 격자 맞추기"가 맞다.

## 지금 코드에서 확인한 것
- **저장:** 촬영은 한 번에 최대 6장, 한 영역만 찍을 수 있다(`src/scanQuality.ts` `SCAN_LIMIT`, `server/index.ts:431`). 읽기는 저장 버튼에서만 시작된다(`SessionWorkspace.tsx:321`). 서버 읽기 자체는 백그라운드다(`server/analysisJobs.ts`). 새로 저장하면 진행 중이던 읽기가 오래된 것으로 처리돼 버려진다(`server/analysisTask.ts` `taskTarget`).
- **맵:** 사진 위치는 이미 있다(`shared/drawingProjection.ts` `space:'photo'`). 그런데 `shared/drawingLayout.ts`가 그 위치를 줄 목록으로 바꿔 버린다(`src/PhotoLayoutBoard.tsx`). 사진 배경, 실제 위치 표시, 핀치 확대는 없다.
- **격자 맞추기 재료:** 원근 변환(`shared/photoGeometry.ts` `photoFrameTransform`, `shared/estimatedGeometry.ts` `frameFromCorners`), RANSAC 판 맞추기(`shared/catanSlotSuggestion.ts` `boardFit`), 격자 맞추기(`diceLattice`)가 있다.
- **TI4 자료:** 타일 51개 번호와 행성 이름(`public/game-art/real-boards/twilight-imperium-4/board.json` `tableModel.printedFacts.systems`), 메카톨 렉스는 18번. 공식 배치(프리셋) 데이터는 없지만 필요 없다.
- **정정:** 조각 편집기(`src/GameEssentials.tsx` `GenericComponents` editor: 삭제·개수 `Stepper`·이름)가 있다. 탭 연결(`selectScenePiece`), 원사진 조각 표시(`src/PhotoTargets.tsx` `TargetCrop`), 재읽기 때 사용자 수정 보존(`server/observationFusion.ts`)도 있다.
- **숫자:** TI4 팩에는 승점·라운드 숫자 항목이 없다(`phase`, `record-note.economy` 같은 글 항목만 있음). 사진에서 셀 수 있는 것은 명령 토큰·교역품 개수(색별)다.

## 사용자가 받는 것 (v1)
1. **저장:** "테이블 저장"을 누르고 은하 → 각 플레이어 자리 순서로 여러 장을 찍고 닫으면 끝. 질문은 없다. 읽기는 서버에서 자동으로 이어진다.
2. **되돌리기 화면:**
   - 가운데 큰 **은하 육각 맵**: 타일 번호·이름과, 칸마다 유닛·명령 토큰(예: "빨강 전함 2").
   - 둘레에 **플레이어 판넬**: 찍은 순서대로, 원사진 위에 읽은 물건 표시.
   - 옆에 **짧은 숫자 목록**: 플레이어별 명령 토큰·교역품 개수.
   - 핀치·버튼 확대, 원사진은 탭 한 번.
3. **정정:** 맵의 표시를 탭하면 원사진의 그 부분과 이름·개수·삭제 편집이 한 시트에 뜬다. 저장하면 재읽기에도 유지된다.
4. 위치는 모두 "추정"으로 표시한다. 확실하지 않은 것은 "?"로 표시한다.

## 구현 단계
**1. 은하 격자 맞추기 (순수 로직, 무료)**
- 새 파일 `shared/hexLatticeFit.ts`:
  - 은하 사진의 `systems` 타일 상자 중심들로 육각 격자를 맞춘다(아핀 변환, RANSAC으로 이상치 제거). `boardFit`·`diceLattice` 패턴을 따른다.
  - 타일마다 축 좌표(q,r)를 낸다. 원점은 메카톨(18번 또는 "Mecatol Rex"), 없으면 중앙 타일이다.
  - 유닛·토큰은 상자 아래쪽 중심을 같은 격자로 옮겨 가장 가까운 칸에 넣는다(서 있는 플라스틱 유닛 보정). 너무 멀면 "칸 밖"으로 둔다.
- 새 파일 `shared/ti4Catalogue.ts`: 읽은 `tileLabel`·`printedName`·`planets`를 `printedFacts.systems`와 맞춰 "18 Mecatol Rex"처럼 이름을 붙인다.
- 게임별 칸 자산 대신 작은 선언 하나만 둔다: `gamepacks/policies/photo-map.json`(어떤 구성물로 격자를 만드는지, 격자 종류, 원점 힌트). TI4만 넣고, 다른 게임은 선언이 없으면 일반 사진 맵을 쓴다.

**2. 맵 화면**
- 새 파일 `shared/photoMapProjection.ts`: 사진 위치 조각들을 은하 육각 좌표 또는 사진 좌표(일반 판넬)로 바꿔 표시 위치와 "칸 밖" 목록을 낸다.
- 새 파일 `src/PhotoMapBoard.tsx`:
  - 은하는 그린 육각형에 라벨을 단다.
  - 플레이어 판넬은 원사진 배경 위에 실제 위치 표시를 단다.
  - 확대는 `BoardWorkbench`(`src/GameBoardRecord.tsx`)를 재사용하고, `src/gestures.ts`에 핀치 확대를 추가한다.
  - 표시는 실제 DOM 버튼으로 만든다(`data-drawing-piece`·`data-assertion-id`, 측정 도구 호환).
  - `RestorationSceneView.tsx:96`의 `PhotoLayoutBoard` 자리에 연결하고, 판넬 배치는 `layoutRestorationScene`(`shared/sceneLayout.ts`)를 쓴다.
- 새 파일 `src/ResumeNumbers.tsx`: 읽은 조각에서 플레이어별 명령 토큰·교역품 개수를 세어 항상 보이게 한다(가로 화면에서는 맵 옆, 세로 화면에서는 맵 아래). 기존 `phase` 등 글 항목도 짧게 둔다.
- 새 파일 `src/MarkerSheet.tsx`: `TargetCrop` + 기존 `GenericComponents` 편집기 + "원사진" 버튼(`PhotoDialog`, 해당 영역으로 자동 확대).

**3. "찍고 바로 끝" 저장**
- `src/Capture.tsx`·`src/SessionWorkspace.tsx`: "테이블 저장" 촬영 한 번에 영역 고정 없이 최대 10장을 찍는다(공개 장면 읽기). 카메라를 닫으면 저장과 읽기가 자동으로 시작된다(저장 버튼만 시작점이던 규칙을 이 흐름에서는 바꿈).
- `SCAN_LIMIT`과 서버 `batchPath`(최대 6) 제한: 6장씩 작업을 나눠 순서대로 처리한다.
- `server/analysisTask.ts`: 같은 테이블 저장의 후속 작업이 앞 작업을 오래된 것으로 버리지 않게 한다(같은 저장 묶음끼리는 이어 붙임).
- 업로드가 끝날 때까지는 기다리되, 진행 표시만 하고 질문은 없다.

**4. 실물 검증**
- BGG 공개 TI4 진행 중 사진을 모아 정답(타일 위치, 칸별 유닛 수)을 봉인한다. 6장 정도, `~/KeepBoard-private/round18/ti4/`에 둔다.
- 무료 검증: 손으로 표시한 상자로 격자 맞추기·칸 배정 정확도를 잰다.
- 모델이 TI4를 얼마나 읽는지는 유료 판독이 필요하다. 기존 12/1 Claude 6회와 별도로 횟수 승인을 그때 따로 요청한다.
- 실사용: 사용자 본인이 아이폰으로 저장 → 되돌리기 1회(시간, 막힌 곳 기록).

## 하지 않을 것
- 사진 여러 장 이어 붙이기(스티칭). 플레이어 사진은 따로 판넬로 둔다.
- 숨은 정보(손패·덱 순서), 게임별 칸 자산·프리셋 파일 만들기, 정리 안내 글 강화.
- 저장할 때 질문하기.

## 검증
- 단위 시험:
  - 격자 맞추기: 회전·원근 기울기·빠진 타일·이상치 포함 합성 상자.
  - 칸 배정, 타일 이름 맞추기, 숫자 목록 세기.
  - 6장 넘는 저장의 작업 분할과 이어 붙이기.
- 화면: 390×844 Chrome·WebKit 세로·가로 캡처와 `tools/compact-ui-metrics.mjs` 지표(AGENTS.md 항목) 전후 비교.
- 전체 `npm test`·`npm run build`.
- 실사진: 봉인 정답 대비 타일 위치·칸별 유닛 수를 분모와 함께 보고한다(오독·모름·누락·오배치·미배치).
- 작업 공간에서만 하고, 본 저장소 병합과 커밋은 요청이 있을 때만 한다.
