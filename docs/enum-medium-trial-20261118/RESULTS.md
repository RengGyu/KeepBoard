# enum·medium 시험 — 첫 스키마 거부로 중단

**첫 킹도미노 요청이 HTTP400 `invalid_json_schema`로 거부돼 사용자 규칙대로 중단했다. 요청 시도1/6·자동/수동 재호출0, 나머지5사진 미실행이다. 실제 과금 여부를 따로 확인한 것은 아니다.** 스키마·프롬프트·선언·제품을 결과 뒤 수정하지 않았다.

**최초 npm test 실행의 실패5건도 기록한다.** 오래된 합성 enum 응답4·최종진행 저장 전 폴더정리1을 테스트에서 보수했다. 최종 전체 **1813 PASS / 실패0 / 취소0 / browser skip1 / 총1814**, 타입 포함 build exit0. 실제Chrome fixture91/91은 skip과 별도다. 마감에서 호출전 전체 게이트의 동결914파일 SHA가 그대로임을 확인했으며 같은 전체 검사를 다시 실행하지 않았다. [검증·실패 구분](CHECKS.md).

## 1. 사진별 비교

초, 업로드 직전 기준. `맞/모/보`는 기존 봉인 순서의 맞음/모름/보류다. medium은 판독 응답이 없어 구조·값·미독 표본·format-invalid·유보구조·enum 위반·분류unknown을 **모두 평가불가**로 둔다. 0으로 채우지 않았다.

| 게임 / 사진 | high 첫표시 / 완료 | medium 첫표시 / 완료 | high 구조3 → medium | high 값5 → medium | enum 위반 / 분류unknown |
|---|---:|---|---|---|---|
| 티켓 / clean | 57.4 / 78.1 | 미실행 | 맞·맞·맞 → — | 맞·맞·맞·맞·맞 → — | — / — |
| 티켓 / 가림 | 59.1 / 100.3 | 미실행 | 맞·맞·모 → — | 맞·맞·맞·맞·맞 → — | — / — |
| 윙스팬 / clean | 72.0 / 129.4 | 미실행 | 모·맞·모 → — | 맞·보·맞·맞·맞 → — | — / — |
| 윙스팬 / 가림 | 43.1 / 92.9 | 미실행 | 모·맞·맞 → — | 맞·보·맞·맞·맞 → — | — / — |
| 킹도미노 / clean | 91.2 / 112.0 | 없음 / 실패6.294초¹ | 모·맞·맞 → — | 맞·맞·맞·맞·맞 → — | — / — |
| 킹도미노 / 원근 | 94.2 / 113.9 | 미실행 | 맞·모·맞 → — | 보·맞·맞·맞·맞 → — | — / — |

¹ 6.294초는 **실패 terminal 상태에 도달한 시간**이며 성공 완료 시간이 아니다. provider HTTP400이고 로컬 job 시작202·조회200·state failed·candidate0이었다. 첫 값 표시가 없었다. 오류는 `text.format.schema`의 첫Terrain 값 `v` enum에서 발생했다. 실제 요청은 기본모델gpt-6.1-terra·medium·retry0·사진1장·기존high와 같은 준비이미지SHA였고, 지형 두 속성에 정규6값 enum과 목록밖 금지문이 들어갔다.

provider 원문: `" is not allowed in string literals for structured outputs (strict=true).` 기존 wire가 값을 JSON-encoded string으로 보내므로 enum에 `"forest"`처럼 따옴표 문자가 포함된 표현이 들어간 것이 직접 거부 위치다. 로컬 테스트의 enum/anyOf 검사가 실제 API의 이 제한까지 입증하지 못했다. 첫 schema수락 마커를 만들지 않았고 STOP 마커와 중복·예산 guard가 후속 전송을 막는다.

## 2. 합계·권고

high 완료 중앙값106.1765초, 구조맞음12/18·값맞음27/30이다. medium 성공0건이므로 중앙값 변화율·맞음 증감·30%/값26/구조11 문턱을 계산하지 않는다. **전환 근거가 없어 현행high 유지 권고**, 기본값은 그대로다.

원봉인 값30개 중 enum 지형값 항목은0개여서 enum 적용 값 정확도는 사전 기준대로 분모0·평가불가다. 나머지30개도 medium응답이 없어 비교불가다. 두 메모 오류는 보류로 고정했고 메모·채점을 수정하지 않았다. 강도와 요청schema 두 변수가 섞인 계획이었으나 이번에는 시간·정확도 효과 자체를 측정하지 못했다.

## 3. 화면·캡처·저장 흐름

호출전 기존22+개발자료12의 모든 고정 지표는 전후 동일: 지표별 **악화0사례/0게임·개선0사례/0게임**이다. 별도Calico1도 동일하다. [지표마다 전후값·양방향수·색미적용 수](MEASUREMENTS.md), [2107사례 감사9지표](PRECALL_AUDIT.md). 이는 저장본 호환이며 새 medium 품질이 아니다. medium 결과 화면은 없어 12조건 화면 지표·색미적용 수·악화/개선은 판정불가다.

| 사진 | high 저장본 현재표시 Chrome / WebKit | medium |
|---|---|---|
| ttr-clean | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/ttr-clean-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/ttr-clean-WebKit-390-screen1.jpg) | 미실행 |
| ttr-occluded | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/ttr-occluded-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/ttr-occluded-WebKit-390-screen1.jpg) | 미실행 |
| wings-clean | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/wings-clean-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/wings-clean-WebKit-390-screen1.jpg) | 미실행 |
| wings-occluded | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/wings-occluded-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/wings-occluded-WebKit-390-screen1.jpg) | 미실행 |
| king-clean | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/king-clean-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/king-clean-WebKit-390-screen1.jpg) | [실패 직후Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/live/king-clean/first-final-chrome.jpg) |
| king-oblique | [Chrome](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/king-oblique-Chrome-390-screen1.jpg) / [WebKit](/Users/jeonggyuju/KeepBoard-private/enum-medium-trial-20261118/after/captures/king-oblique-WebKit-390-screen1.jpg) | 미실행 |

Chrome에서 새기록→원사진 업로드→실제job→schema거부까지 실행했다. 결과 실물이 없어 정정→저장→reload→재개와 WebKit의 같은 결과검사는 실행하지 않았다. 사진 저장 자체는 확인됐고 브라우저 pageerror0이었다. 실패 후 추가 읽기전용 캡처 도구의 저장버튼 대기는 timeout이어서 WebKit통과 근거로 쓰지 않는다. 호출전 저장본의 실제 정정/저장/reload34·공통재개32(전용native2 N/A)와 구분한다.

## 4. 다음 후보·횟수·커밋

후보1건: **공통 enum 전송 표현 재설계**. JSON-encoded 문자열 안의 따옴표 대신 정식 문자열을 enum으로 전달하고 어댑터에서 기존 literal 표현으로 잇는 방식을 검토할 수 있다. 아직 구현하거나 재호출하지 않았다. 사진 품질·게임별 인식 문제의 새 후보는 만들 근거가 없다. 수정 후 호출에는 새 사용자 승인이 필요하다.

- 요청시도 **1/6**, 재호출0·추가job0·나머지5미실행·배포0. 키내용은 열거나 출력하지 않고 기존 앱 파일 설정 경로만 사용했다.
- 호출전 커밋 `5e593acd390ebe2a06acd538178340b5ea98c853`. 결과 문서 커밋은 최종응답과 `git log -1 --format=%H -- docs/enum-medium-trial-20261118/RESULTS.md`로 확인한다.
- 호출 후 제품/도구/테스트914·갱신 보호334·원본63·호출전 도구7 SHA 변경0. 기존보호334와의 최초 비교는 승인된 요청3파일만 변경·나머지331불변이다. 원사진/메모/high응답은 그대로다.
- 원시 요청·HTTP 오류·job·원뷰·원측정·캡처는 private `enum-medium-trial-20261118/`에 보존한다. 근거SHA는 `closing-pins.json`, `STOP.json`, `paid-ledger.jsonl`, `first-request-schema-proof.json`에 있다.

계획은3게임6사진 표본이었으나 성공판독0건으로 중단됐다. medium 대 high 우열이나 다른 게임 정확도로 확대해석하지 않는다.
