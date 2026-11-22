**봉인 6칸의 주원인은 (나) 시장 카드 배치 없음 3칸(킹 오브 도쿄 1장), (바) 판 질문 조건 미충족 3칸(코드네임 1장)이다.** 시장 카드 1칸은 이름을 읽었지만 위치 상자가 무효라 봉인한 실물과의 대응도 확인할 수 없었다. 두 사진에서 저장 주소는 0/6, 두 후보의 질문은 각각 0건이었다.

**마감 검증** 기준 ba12e3f에서 전체 `npm test` 1,961/1,961 통과(실패·건너뜀 0), `npm run build` 통과. 첫 실행은 Chrome을 시험 프로세스와 같은 macOS 격리 안에 띄워 Chrome 자체 격리 초기화가 실패했고, 실제 DOM 연결 검사 1건이 실패해 중간 종료했다. Chrome을 별도 프로세스로 실행한 뒤 같은 전체 테스트를 다시 돌렸다. [첫 실행 로그](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/checks/npm-test.log) · [전체 재실행](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/checks-final/npm-test.log) · [빌드](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/checks-final/npm-build.log)

## 칸별로 어디서 멈췄나

원응답에 해당 이름의 관측 행이 있는지, 그 행이 원사진의 실물에 대응하는지, 실물에 칸 주소가 저장됐는지를 구분했다. 주원인은 한 칸에 하나씩 셌다. 시장 3칸은 시장에 대한 공간 배치 주장이 처음부터 0개여서 (나)다. 단어 3칸은 실물에서 단어판까지의 연결이 있었으나 사진 내 위치만 반환했고, 이를 사용자가 보완할 질문의 조건에서 멈춰 (바)다. 가운데 카드처럼 이름이 있고 실물 대응만 불명인 경우도 표에 표시했다. 이 정의에서 (가) 관측 행 누락, (다) 방향·축 오배치, (라) 맞는 주소 보류, (마) 봉인 주소 저장은 각 0칸이다. 여섯 칸 중 실물의 사진 위치까지 확인한 것은 5칸이다. [킹 오브 도쿄 봉인](../goal-ninth/seals/king-of-tokyo-8678953.json) · [코드네임 봉인](../goal-ninth/seals/codenames-8871084.json)

| 사진 · 봉인 칸 | 모델 관측과 실물 확인 | 요청·게임팩의 선언 | 원응답의 대상 판 · 방향 · 배치 | 질문 / 저장 주소 | 처음 막힌 곳과 질문이 닫힌 곳¹ |
|---|---|---|---|---|---|
| 킹 오브 도쿄 S1 · r1c1 | ENERGY DRINK, item-13. 위치·그림 일치 | power-market 1×3, r1c1 있음 | 시장 판 0개, 시장 방향 없음, 이 카드의 배치 0개 | 없음 / 없음 | **나**. 공간 저장 10행, 영역 대조 88행, 전체 판 수 조건 149행 |
| 킹 오브 도쿄 S2 · r1c2 | COMMUTER TRAIN, item-12에 이름·비용 4·market이 있음. 상자 무효로 봉인 실물 대응 불명 | 같은 선언, r1c2 있음 | 시장 판 0개, 방향 없음, 해당 이름 행의 배치 0개 | 없음 / 없음 | **나**. 상자 검사 95·115행도 실패. 공간 저장 10행, 질문 88·149행 |
| 킹 오브 도쿄 S3 · r1c3 | EXTRA HEAD, item-11. 위치·그림 일치 | 같은 선언, r1c3 있음 | 시장 판 0개, 방향 없음, 이 카드의 배치 0개 | 없음 / 없음 | **나**. 공간 저장 10행, 질문 88·149행 |
| 코드네임 S1 · r1c2 | MOSCOW, item-28. 위치·단어 일치 | words 5×5, r1c2 있음 | board-1 → words, 방향 null, 식별 근거 unknown. photo-local, 주소 null | 없음 / 없음 | **바**. 공간 저장 13행, 판 재검사 41행, 질문 103·149행 |
| 코드네임 S2 · r2c4 | SUIT, item-19. 위치·단어 일치 | 같은 선언, r2c4 있음 | 같은 판·방향·근거, photo-local, 주소 null | 없음 / 없음 | **바**. 공간 저장 13행, 판 재검사 41행, 질문 103·149행 |
| 코드네임 S3 · r5c1 | DWARF, item-6. 위치·단어 일치 | 같은 선언, r5c1 있음 | 같은 판·방향·근거, photo-local, 주소 null | 없음 / 없음 | **바**. 공간 저장 13행, 판 재검사 41행, 질문 103·149행 |

¹ **공간 저장**은 `server/ai/spatialAssembly.ts`다. 10행에서 같은 관측의 배치를 찾고 13–15행에서 등록 판·영역·정식 주소로 저장 칸을 정한다. **판 재검사**는 `shared/spatialObservation.ts:41`이다. **질문**은 후보 `2adc604`의 `shared/userBoardQuestions.ts`다. 88행에서 영역 일치를 검사하고, 94행에서 방향을 0°로 가정해 판을 다시 검사한다. 103–107행은 원래 프레임과 보이는 표지 근거(`visible-landmarks`)가 남아야 방향 질문을 허용한다. 149행은 응답 전체의 판 수가 0일 때만 판 누락 질문을 허용한다. 두 조건 모두 실패하면 152행에서 다음 템플릿으로 넘어간다. 이전 후보 `137c1ea`에서 같은 위치는 각각 81, 87, 96, 136, 139행이다. [공간 저장](/Users/jeonggyuju/Project_folder/KeepBoard/server/ai/spatialAssembly.ts:10) · [판 검증](/Users/jeonggyuju/Project_folder/KeepBoard/shared/spatialObservation.ts:41) · [2adc604 질문](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-test-source/shared/userBoardQuestions.ts:74) · [137c1ea 질문](/Users/jeonggyuju/KeepBoard-private/goal-ninth/candidate-test-source/shared/userBoardQuestions.ts:81)

**킹 오브 도쿄.** 모델이 반환한 판 4개는 도쿄 시내 1개와 몬스터 개인판 3개였다. 네 판 모두 방향이 null이지만 시장과 일치하는 판은 없다. 배치 5개 중 시장 카드 배치도 0개다. 카드의 촬영 영역 `market`은 세 카드 모두에 기록됐다. 이 값만으로는 시장 줄 `power-market`의 어느 칸인지 정할 수 없다. 질문의 판 누락 검사는 전체 판 수 4를 사용했다. [시장 질문 선언](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-test-source/gamepacks/policies/photo-board-corners.json:155) · [봉인 실물과 관측 중심 사진](/Users/jeonggyuju/KeepBoard-private/goal-twelfth/king-of-tokyo/source-observation-centers.jpg)

**시장 가운데 카드의 추가 손실.** 원행의 상자는 `[ymin,xmin,ymax,xmax] = [527,144,270,266]`이다. 상단 527이 하단 270보다 커서 v7이 이름과 비용을 보존하고 상자만 `invalid-box-geometry`로 보류했다. 원사진 가운데 카드에 대응하는 유효 중심이 없으므로 12회차의 봉인 채점에서 이 행은 계속 실물 미특정이다. 질문은 상자 검사와 별개로 시장 판 조건에서 닫혔다. 질문이 열렸더라도 중심이 null인 이 관측은 현재 투영 대상에서 제외된다. 봉인 채점은 그대로 유지했다. [투영 대상 자격](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate/shared/userBoardQuestions.ts:219) [압축 상자 검사](/Users/jeonggyuju/Project_folder/KeepBoard/server/ai/terraCompact.ts:95) · [보류 사유](/Users/jeonggyuju/Project_folder/KeepBoard/server/ai/geminiGameReader.ts:115) · [12회차 실물 대응표](/Users/jeonggyuju/KeepBoard-private/goal-twelfth/score-p3.py:7)

**코드네임.** 단어판 1개와 사진 내 배치 30개(단어 20개, 덮개 10개)가 있었다. 배치 30개 전부 정식 주소가 null이다. 모델은 원응답에 단어가 서로 반대 방향으로 인쇄돼 격자의 기준 읽기 방향을 확정할 수 없었다고 적었다. 후보와 같은 방식으로 판의 방향만 0°로 채워 재검사해도 판 근거가 `unknown`이고 프레임이 null로 남았다. 방향 질문이 여기서 닫혔고, 판 수가 1이라 판 누락 질문도 닫혔다. [단어판 선언](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-test-source/gamepacks/policies/photo-board-corners.json:425) · [관측 중심 사진](/Users/jeonggyuju/KeepBoard-private/goal-twelfth/codenames/source-observation-centers.jpg)

## 같은 원응답을 세 버전으로 재생한 결과

각 셀은 **저장된 관측 실물 수 / 명시적으로 저장된 칸 수 / 봉인 정답 수**다. 분모는 사진당 구조 문항 3개다. 칸이 없는 실물도 사진 기록에는 남을 수 있다.

| 사진 | 제품 101bec3 | 후보 137c1ea | 후보 2adc604 | 후보별 질문 수 |
|---|---:|---:|---:|---|
| 킹 오브 도쿄 8678953 | 43 / 0 / 0 | 43 / 0 / 0 | 43 / 0 / 0 | 0, 0 |
| 이스탄불 9062174 | 81 / 16 / 3 | 81 / 16 / 3 | 81 / 16 / 3 | 0, 0 |
| 코드네임 8871084 | 30 / 0 / 0 | 30 / 0 / 0 | 30 / 0 / 0 | 0, 0 |
| **합계 · 같은 3장** | **154 / 16 / 3** | **154 / 16 / 3** | **154 / 16 / 3** | **0, 0** |

제품에는 네 모서리 판 확인 질문 기능이 없다. 두 후보에서는 실제 질문 함수를 실행해 빈 목록을 확인했다. 세 버전의 154개 행에서 관측 참조·종류·촬영 영역·상자·속성·원배치·저장 칸이 같았다. 12회차 원장의 두 후보와도 저장 여부·상자·속성·칸이 모두 일치했다. 이스탄불은 180°로 등록한 도시판의 16칸이 모두 기존 사진 대조표와 일치했다. 봉인 정답 3/9, 보류 6/9, 저장 칸 오배치 0/16은 같은 3장에서 얻은 결과다. [검산 원장](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/verified.json)

### 12회차의 첫 조립과 앱의 조립

| 팩을 넣은 방식 | 킹 오브 도쿄 | 이스탄불 | 코드네임 |
|---|---|---|---|
| 수집기 첫 방식, 카탈로그 팩 그대로 | 허용 목적지 양식 없음, 조립 예외 | 같은 조립 예외 | 실물 30, 칸 0 |
| 앱 방식, effectiveRecognitionPack 적용 | 실물 43, 칸 0 | 실물 81, 칸 16 | 실물 30, 칸 0 |

첫 방식의 예외는 두 사진 모두 저장 결과를 만들기 전에 발생했다. 이를 정답 0점이나 관측 누락으로 세지 않았다. 세 버전 각각에서 두 방식으로 같은 현상을 재현했다. [첫 수집기의 팩 선택과 호출](/Users/jeonggyuju/KeepBoard-private/goal-twelfth/read-p3.mts:17) · [12회차 재조립](/Users/jeonggyuju/KeepBoard-private/goal-twelfth/replay-p3.mts:20) · [허용 목적지 검사](/Users/jeonggyuju/Project_folder/KeepBoard/server/ai/observationAssembly.ts:43)

앱은 세션의 고정 팩에 `withRestoration`과 `effectiveRecognitionPack`을 적용한다. 작업 생성 시 그 팩을 복제해 판독 작업에 넣고, 서버가 같은 팩으로 `analyzeHostedObservation`과 `assembleObservations`를 호출한다. 조립에 필요한 미귀속 실물 필드는 `effectiveRecognitionPack`에서 추가한다. 카탈로그 자체가 `withRestoration`을 거친다. 세 사진·세 버전에서 **동일한 카탈로그 팩에서 12회차와 서버의 두 팩 조립식을 실행해 필드 단위로 일치**했고, 앱 방식으로 다시 생성한 계획도 보존된 `plan.json`과 전부 일치했다. [카탈로그](/Users/jeonggyuju/Project_folder/KeepBoard/gamepacks/catalog.ts:17) · [세션 팩](/Users/jeonggyuju/Project_folder/KeepBoard/server/index.ts:163) · [작업 준비](/Users/jeonggyuju/Project_folder/KeepBoard/server/index.ts:562) · [작업에 팩 복사](/Users/jeonggyuju/Project_folder/KeepBoard/server/index.ts:584) · [판독 실행](/Users/jeonggyuju/Project_folder/KeepBoard/server/index.ts:595) · [실물 조립](/Users/jeonggyuju/Project_folder/KeepBoard/server/hostedObservation.ts:50) · [미귀속 필드](/Users/jeonggyuju/Project_folder/KeepBoard/shared/recognition.ts:37)

기본 사진 저장의 스캔 경로도 별도로 실행했다. 서버는 단일 사진을 스캔 단위로 준비하고 같은 유효 팩으로 판독한 뒤 `projectScanResults`로 저장용 값을 구성한다. 빈 기록·공개 원사진 1장·봉인 당시 4인 설정에서 스캔 계획은 실행별 작업 ID를 제외하고 보존 계획과 일치했다. 세 버전 모두 스캔의 최종 투영과 12회차식 조립의 실물별 값·칸이 154/154개 일치했다. 스캔 영수증에서도 두 후보의 질문은 0건이었다. [스캔 계획](/Users/jeonggyuju/Project_folder/KeepBoard/server/scanObservation.ts:44) · [스캔 실행](/Users/jeonggyuju/Project_folder/KeepBoard/server/scanExecution.ts:60) · [같은 판독기로 연결](/Users/jeonggyuju/Project_folder/KeepBoard/server/scanObservation.ts:69) · [저장 시 투영](/Users/jeonggyuju/Project_folder/KeepBoard/server/analysisTask.ts:62)

확인 범위는 고정 high 응답의 저장용 투영과 질문 생성까지다. 12회차 수집기는 실제 사용자 세션 없이 실행했으므로 이전 수동 정정이 있는 세션이나 화면에서 저장·새로고침한 결과는 미측정이다. 후보 UI도 같은 `receiptContexts`에서 나온 질문에 세션·사진 검사를 추가하므로 이번 세 응답처럼 그 단계에서 0개이면 화면에 전달될 질문도 없다. [영수증 경로](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate/shared/userBoardQuestions.ts:303) · [세션 경로](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate/shared/userBoardQuestions.ts:523) · [화면 호출](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate/src/SessionWorkspace.tsx:521)

## 코드네임 개발 사진과 새 사진은 어디서 갈렸나

개발 사진은 11회차에서 이미 만든 최종 질문·답변 원장으로 대조했다. 같은 개발 사진에 기록된 최종 응답 2건 중 질문이 열린 1건(원장 키 끝 `33712cd6`)을 사용했다. 13회차 재생에 넣은 모델 원응답은 12회차의 3개뿐이다.

| 단계 | 개발 사진 90a8ed17, 질문이 열린 응답 | 12회차 새 사진 8871084 |
|---|---|---|
| 대상 실물 관측 | 단어 25개에 중심 있음 | 봉인 단어 3개 모두 중심 있음. 전체 단어 20, 덮개 10 |
| 선언 | public-word-grid, words 5×5 | 동일한 템플릿·프레임 SHA, 25칸 |
| 해당 판 / 방향 | board-A 있음 / null | board-1 있음 / null |
| **방향만 보충했을 때 판 식별** | **visible-landmarks로 프레임 유지**. 이 검사를 통과한 판이 missing-direction 질문에 기록됨 | **unknown으로 프레임 상실**. 같은 검사에서 프레임 null, 영역 목록 비어 있음 |
| 모델이 주장한 칸 | 단어 25개에 대조 가능한 주소 있음 | 30개 모두 photo-local, 정식 주소 없음 |
| 질문 → 정합 결과 | 1건 → 네 모서리로 25/25칸, 모델 주소와 사용자 투영 일치 | 0건 → 저장 칸 0, 봉인 0/3 |

질문 여부를 가른 첫 조건은 판 식별 근거다. 두 사진 모두 단어를 관측했고, 같은 격자를 선언했고, 판 방향은 비어 있었다. 새 사진에서 덮개가 보였다는 사실만으로 질문 실패의 원인을 덮개라고 단정할 수 없다. [개발 질문·답 원장](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/group-final/outcomes.json.gz) · [게임별 원장](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/group-final/calls.json) · [개발 사진 대조](/Users/jeonggyuju/Project_folder/KeepBoard/docs/goal-ninth/P2-REPLAY.md:53)

## 원인별 공통 개선안

| 관측된 원인 | 제안 | 근거와 한계 |
|---|---|---|
| 다른 판이 있어 대상 영역의 누락 질문이 막힘 | 선언 영역별로 해당 판이 없는지 검사하고, 그 영역에 속한 실물이 관측된 경우 사용자에게 영역 확인을 제안한다. | 킹 오브 도쿄 1장. 판 없는 사진에서 질문이 늘어나는지는 미측정 |
| 판 윤곽·실물은 있으나 모델의 판 식별 근거가 unknown | 요청 템플릿, 응답의 영역, 사진 내 실물 연결이 일치할 때 사용자가 그 판과 방향을 함께 확인할 수 있게 한다. 주소 수락은 사용자 정합 뒤에만 검토한다. | 질문이 막힌 새 사진 1장, 기존 조건으로 열린 개발 사진 1장. 새 조건의 오배치율은 미측정 |
| 관측 이름은 있으나 상자가 무효 | 해당 관측의 위치 정정이 가능하도록 원사진에서 실물 중심을 지정하는 방식을 검토한다. 이름만으로 같은 실물이나 칸을 확정하지 않는다. | 킹 오브 도쿄 1장·카드 1개. 카드 중심을 복구해도 시장 판의 누락은 별도로 처리해야 한다. |

## 재생 근거

| 독립 사진 | native.json SHA-256 |
|---|---|
| 킹 오브 도쿄 8678953 | `4a03f253b061171a8aa0310dfa6712272be6260ab623e97b032414024f8b2b83` |
| 이스탄불 9062174 | `4f7fb97f03787ae78e9d0ea3b3dcae26f0c5eb0415b8583b44ca138ea82052e0` |
| 코드네임 8871084 | `dafef8cb99591bb5cd385fc14d9c26641282b710eb69d77012296990b7567123` |

재생 전후 SHA가 12회차 기록과 일치했다. 각 버전의 응답 수신 함수에 저장 바이트를 넣었다. 새 판독 0회, 인증 조회 0회. [재생기](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/replay.mts) · [원장 검산 스크립트](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/check.py) · [제품 원장](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/101bec3.json) · [137c1ea 원장](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/137c1ea.json) · [2adc604 원장](/Users/jeonggyuju/KeepBoard-private/goal-thirteenth/2adc604.json)

검산 원장 `verified.json`의 SHA-256은 `ac280016898dabc179ed9e2dbd33cad033b8f8ea4538e91078e26950473ee2b3`이다.
