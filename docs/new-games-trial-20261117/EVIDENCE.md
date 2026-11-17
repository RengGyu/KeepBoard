# 검증 근거 — 호출 전 고정과 실제 라운드 구분

최종 VERIFIED: 실제 기본Terra/high **6/6 HTTP200·retry0**, 각 기록 job1개·총6개 완료. Chrome/WebKit 정정·저장·reload·재개12/12 및 읽기 전용 실제 touch12/12 통과. 결과 후 제품/선언/프로필 수정0·예외 수정0·배포0. 키 내용은 열거나 출력하지 않았고 앱 내부 파일 로더에만 연결했다. `.keepboard`는 읽거나 포함하지 않았다.

전체 `npm test`1789/1790 PASS·fail/cancel0·browser skip1·exit0, 타입 포함 `npm run build`exit0이다. 전체 검사는 호출 전 동결 제품에서 실행했고, 실제 라운드 마감에도 **소스504 SHA 동일**을 검증했다. 문서·private 측정만 추가했으므로 제품 변경 없는 동일 전체검사를 반복하지 않았다. Node에서 건너뛴 항목은 `compact UI measurement against real Chrome DOM ranges`이며 브라우저 측정은 실제 양 엔진12조건 원시자료로 따로 증명한다. 기존22조건·고정9회귀도 호출 전에 통과한 근거를 유지한다.

마감의 `verification-final.json`: source504/보호334/원11·봉인6쌍 불변, provider 예약6/HTTP2006·retry0·정정 후 extra job0, 저장/재개12·touch12 성공을 확인한다. 사진당 sealed structures3/values5의 원값·SHA를 유지하며 판정만 별도 파일에 썼다. 구조12맞음/6모름, 값27맞음/3보류(실제 오독1·봉인 메모 오류2), 미독표본28개17안보임/4보이는빈값/7불가다. 모든 채점은 정정 전 `original-view.json`에만 근거한다.

마감 후 소유 검수 서버58191을 종료했고 listener가 없음을 확인했다. 브라우저는 각 도구의 finally에서 닫았다. 타 프로세스와 기존7미추적 파일은 건드리지 않았다. `final-evidence-inventory.json` SHA256: `c36ee40b77d537d9398535c2a670716fb6edab53dc0ef07db59be2f077489b0f`.

시간은 실제 사진 file input 투입 직전 timestamp부터다. 첫 결과는 DOM observer가 처음 본 기존 EarlyScanValues 항목 또는 실제 piece이며, 완료는 1초 간격 job poll의 terminal state다. 업로드/전처리/요청/조립 시간이 포함되고 실폰 네트워크 latency 인증은 아니다. 사진별 `read-summary.json`의 POST 기록은 생성201·업로드200·job202, provider200이다. 실제 createApp/Store/LunaGameReader의 기본 Terra/high와 real fetch를 사용했고, mock·응답 주입·저장본 재생으로 이6회를 대체하지 않았다.

Chrome157.0.8103.38/WebKit27.2,390×844/DSF3/mobile/touch. WebKit은 Playwright iPhone13 UA 기반 근사다. 두 엔진 모두 원정정 전 결과에서 `compact-ui-metrics.mjs`v1.5와 exact-pin 적용성 메타데이터를 사용했다. raw DOM/좌표/Range·면·칩·문구·페이지 높이와 각 캡처를 보존했다. 기존11×2 Chrome 회귀와 이번6×2 실결과 측정을 합산하지 않는다. 공개 갤러리 출처와 라이선스 미확인 메모는 봉인 manifest에 있으며 사진·캡처는 로컬 개인 연구용이다.

## 원시자료와 SHA

기본 경로는 `/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/`이다. 키 파일은 이 inventory에도 포함하지 않았다.

| 파일·경로 | 근거 |
|---|---|
| `precall-gate.json`, `protected.json` | 호출 전 커밋·504소스·334보호 SHA |
| `photos-manifest.json`, `*-sealed.json`, `sampling-seed.json` | 사진6·앱 결과 전 메모6·무작위 표본 seed |
| `paid-ledger.jsonl` | 각 사진 예약1+실제HTTP2001, 총6, 준비 이미지 중복 차단 |
| `live/*/original-view.json`, `observations.json`, `job-final.json` | 정정 전 저장 결과·출처 bbox·형식 오류·유보 구조 |
| `live/*/read-summary.json`, `final-job-list.json` | 시간·HTTP상태·실제reader·마지막 job1개 확인 |
| `live/*/metrics-{Chrome,WebKit}.json`, `capture-*.jpg` | 원결과의 두 엔진 화면 측정·캡처 |
| `live/*/engine-results.json`, `before-correction-*.json`, `after-correction-*.json` | 저장·reload·재개·타 실물/receipt/evidence 보존 |
| `touch-check.json` | 실제 tap 진입/닫기12, 추가쓰기/오류0 |
| `grading.json`, `unread-classifications.json` | 봉인48항목의 판정·원관측 refs와 미독28개 가시성 근거 |
| `live-screen-comparison.json` | Chrome/WebKit 지표별 악화 사진/게임과 개선 사진/게임 별도 집계 |
| `verification-final.json`, `final-evidence-inventory.json` | 최종 검증·원시 자료별 SHA/bytes |
| `npm-test.log`, `build.log`, `verification-free-stage.json` | 호출 전 동일제품 전체 게이트. free-stage의 키 대기·0회 상태는 과거 스냅샷 |

## 측정 도구의 중간 실패

private 검수 도구의 중간 실패/재개 로그를 그대로 보존했다. 제품에는 수정하지 않았으며 유료 재시도는 없었다.

- 첫 정정 검증은 assertion revision ID와 field 배열 순서까지 불변이라고 잘못 요구했다. 실제 물리 ID/값/receipt 기준과 정렬 비교로 검사 도구만 바로잡았다.
- 재개 버튼은 닫힌 상세 안에 있었다. hidden locator·조상 상세 여는 순서·대기 promise 오류로 무료 도구가 중단됐다. 이미 저장된 Chrome 수정은 다시 수정하지 않고 기존 저장 상태에서 reload/재개만 이어갔다. 윙스팬 clean의 최초 원시 metrics/capture를 그대로 사용했다.
- 윙스팬 가림 무료 GET의 ECONNRESET 후 브라우저 검사만 재개했다. provider 요청은 재시도하지 않았고 앱 프로세스는 유지됐다.
- 미상 수량의 `+`를 1로 예상한 검수 도구를 기존 Stepper의 min0 동작에 맞췄다. 제품 값 처리 변경은 없다.

원봉인 오류2건(새 이름·숲 왕관)과 판독 오독1건(Avocet→Willet)은 [RESULTS](RESULTS.md)에 구분했다. 평가 기준·사진을 교체하거나 기대값을 수정하지 않았다. 구조 모름6건도 유보 수 또는 값 정답 수와 상쇄하지 않았다.

## 호출 전 기록 — 당시 상태 그대로

아래는 호출 전 문서 커밋262bc04 당시 기록이다. 이후 실제6회 결과는 위의 최종 기록과 구별한다.

전체 npm test 1789/1790 PASS, fail/cancel0, browser skip1, exit0. npm run build exit0; 기존 chunk-size 경고만 있다. 관련 검사만으로 완료를 주장하지 않는다. 당시 실제 새 사진 라운드는 키 연결 대기이며 유료0/6·업로드0·job0이었다.

- 소스 커밋 `f3d4edf8b5ee597ee82e493ecb8a26de20834226`; 전후504 소스 SHA 동일. 보호334와 원11저장본, 봉인6사진/6메모 SHA 유지.
- bc68514 실제2소스 private loader vs현재2107 동일inputSHA; knownButNoDisplayedValue/knownButEmpty 악화 각각0/0게임, 기존 모든 개선ID 유지.
- 같은11×2 Chrome측정22조건 재실행. metrics1.5/동일메타데이터, 새6사진 정확도 근거와 분리. 최초 메타데이터 누락 캡처는 보존 후22전체 재실행, 제품변경0.
- 고정9무료재생 결과·값/basis/unknown·native58 원ID 유지. focused10/10, 선언7/7. 실제Chrome157/WebKit27.2 iPhone13 UA/터치/DSF3를390×844로 맞춰 앱 진입·게임 선택 오류0, 판독 없음.
- 개발 서버 HMR WebSocket 경고는 무료 preflight에서만 보였다. 완료된 실제 production build로 확인 시 양 엔진 오류0이다. 첫 production preflight의 준비 전 접속 실패는 앱 ready 확인 뒤 재실행했다. 이 도구 실행 문제를 게임 시험 결과로 계산하지 않는다.

원시 자료는 `/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/`의 `verification-free-stage.json`, `npm-test.log`, `build.log`, `protected.json`, `precall-gate.json`, `audit-comparison.json`, `ui-comparison.json`, `audit/`, `regression/after/raw`, `regression/after/captures`, `fixed-after.json`, `browser-preflight.json`에 있다. 사진·키·원문·캡처는 Git에 없다. 과거7미추적 파일은 건드리지 않았다.

새 라운드용 private `serve-live.mts`는 실제 createApp/Store/reader를 그대로 사용한다. 기본Terra/high와 automaticRetries0, 실제 fetch 앞 append-only 예약으로 총6/사진당1회·중복prepared image 차단이다. mock/replay결과를 주입하지 않는다. `.keepboard`와 분리한 private app-data를 쓴다. 아직 예약/요청 기록이 없으며 키 연결 때만 시작한다. 소스 커밋 이후 문서만 바뀌어도 원504소스 핀은 반드시 같아야 한다.

재개 지점은 private `RESUME.md`. 결과 후 제품·선언 수정 금지, 사용자 예외만 별도 커밋, 재판독0 원칙을 유지한다.
