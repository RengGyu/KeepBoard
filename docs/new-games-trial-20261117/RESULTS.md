# 새 게임 3종·6사진 실사용 시험 — 2026-11-17

VERIFIED — 유료 **6/6회**, 사진당 1회·기본 Terra/high·자동 재시도 0. 전부 HTTP 200·job 완료이며, 두 브라우저의 정정→저장→새로고침→재개 **12/12 통과**. 결과 후 제품·선언·프로필 수정과 예외 버그 수정은 0건이다.

전체 `npm test` **1789 PASS / 실패 0 / 취소 0 / browser skip 1 (총 1790)**, `npm run build` exit 0. 호출 전에 실행한 전체 게이트와 마감의 제품 소스 504개 SHA가 같다. 보호 334파일·원11저장본·사진6/봉인메모6 SHA도 유지했다. 새 결과를 본 뒤 테스트나 제품을 바꾸지 않았다. 기존 chunk-size 경고는 남는다.

이 결과는 **3게임 6장 표본**이다. 120종 정확도나 실제 iPhone Safari 성능으로 확대 해석하지 않는다. 새 사진에는 제품 변경 전후 비교가 없으며, Chrome/WebKit 비교와 호출 전 기존 22조건 회귀를 구분한다.

## 1. 사진별 결과

구조·값의 순서는 [호출 전 봉인표](PRECALL.md)와 같다. `맞=맞음`, `다=다른 곳`, `모=모름`, `보=판정 보류`. 미독 표본은 **안 보임 / 보이는데 빈 값 / 판정 불가** 순서다. 시간 단위는 초이며 업로드 직전부터 첫 결과 표시·job 완료까지다.

| 게임 / 사진 | 첫 표시 / 완료 | 구조 3개 | 값 5개 | 미독 표본 | 형식 오류 / 유보 구조 |
|---|---:|---|---|---|---:|
| 티켓 투 라이드 / clean | 57.4 / 78.1 | 맞·맞·맞 | 맞·맞·맞·맞·맞 | 1 / 1 / 1 (3개) | 0 / 0 |
| 티켓 투 라이드 / 원근·손 가림 | 59.1 / 100.3 | 맞·맞·모 | 맞·맞·맞·맞·맞 | 1 / 0 / 4 | 0 / 0 |
| 윙스팬 / clean setup | 72.0 / 129.4 | 모·맞·모 | 맞·보¹·맞·맞·맞 | 3 / 2 / 0 | 0 / 0 |
| 윙스팬 / 실제 플레이·손 가림 | 43.1 / 92.9 | 모·맞·맞 | 맞·보²·맞·맞·맞 | 2 / 1 / 2 | 0 / 0 |
| 킹도미노 / near-overhead | 91.2 / 112.0 | 모·맞·맞 | 맞·맞·맞·맞·맞 | 5 / 0 / 0 | 0 / 1 |
| 킹도미노 / 원근·성 가림 | 94.2 / 113.9 | 맞·모·맞 | 보³·맞·맞·맞·맞 | 5 / 0 / 0 | 0 / 1 |

구조 **맞12·다0·모6·보0**, 값 **맞27·다0·모0·보3**. 보류 3건을 정확한 값으로 계산하지 않았다.

- ¹ **실제 값 오독 1건:** 가운데 새는 사진·봉인 메모 모두 `American Avocet`인데 같은 위치의 판독값은 `Willet`이다. 요청한 네 분류 중 보류에 넣고, 알려진 값의 불일치로 별도 명시한다.
- ² **봉인 메모 오류:** 왼쪽 위 새를 `American Goldfinch`로 적었지만 사진 글자는 `Western Tanager`이며 판독값도 후자다.
- ³ **봉인 메모 오류:** 오른쪽 아래 숲 왕관을 2로 적었지만 사진의 뒤집힌 왕관 아이콘은 1개이며 판독값도 1이다. 두 메모의 원값·SHA는 고치지 않았고 맞음으로 소급하지 않았다.

구조의 맞음 중 개수 항목은 봉인한 사진 영역과 대응하는 원관측 bbox·실물 수를 확인한 것이다. 티켓 투 라이드의 노선 관계나 윙스팬의 서식지 소속을 자동 확정했다는 뜻은 아니다. 티켓 투 라이드 더미는 상단 카드만 있고 pile 출력이 없어 모름이다. 윙스팬 개인판·먹이통은 대응하는 판/컨테이너 출력이 없고, 킹도미노의 7×7 경계·하단 5칸도 등록된 격자 출력이 없어 모름이다. 킹도미노 유보 사유는 두 장 모두 `unregistered-board-instance`다. 다른 게임의 유보 0도 미요청 구조의 성공을 뜻하지 않는다.

원 정정 전 관측은 실물 391개·known 속성 849개·unknown 121개다. 이 전체를 정확도 채점한 것은 아니다. 고정 seed `2026111703 + 사진 index`로 뽑은 미독 **28표본**은 안 보임17 / 보이는데 빈 값4 / 판정 불가7이다. 티켓 clean은 미독이3개라 추가 표본을 만들지 않았다. 보이는 빈 값은 지도 도시 글자1·윙스팬 주사위 기호2·새 인쇄 이름1이다. 이름 없는 도미노·반대 면 번호 등의 ‘안 보임’ 판정은 제품의 비해당 mask를 새로 만들거나 숨기는 데 쓰지 않았다.

## 2. 화면 지표·캡처

Chrome 157.0.8103.38과 Playwright WebKit 27.2를 모두 **390×844·DSF3·터치**로 측정했다. WebKit은 iPhone 13 기기 설정에 viewport를 맞춘 Safari 근사다. 각 엔진은 정정 전 같은 원결과를 측정했고, WebKit에서 판독하지 않았다. `tools/compact-ui-metrics.mjs` v1.5를 재사용했다.

아래 각 셀은 **Chrome / WebKit**이다. 행동 요구·단어 중간 끊김(`Range.getClientRects`)·종류값 제목·선언상 비해당 미확인·이름 넘침·값 넘침·칩 패딩 침범은 **12조건 모두 각각 0**이다. 페이지 너비는 전부390px다.

| 사진 | 질문형 상태 | 칩 반복 | 빈 면 | 페이지 높이 px |
|---|---:|---:|---:|---:|
| ttr-clean | 0 / 0 | 0 / 0 | 0 / 0 | 1229 / 1229 |
| ttr-occluded | 0 / 0 | 0 / 0 | 1 / 1 | 1267 / 1267 |
| wings-clean | 0 / 0 | 5 / 5 | 0 / 0 | 1267 / 1267 |
| wings-occluded | 0 / 0 | 4 / 4 | 4 / 4 | 1267 / 1267 |
| king-clean | 1 / 1 | 0 / 0 | 0 / 0 | 1301 / 1301 |
| king-oblique | 1 / 1 | 0 / 0 | 0 / 0 | 1323 / 1323 |

킹도미노에는 `칸 위치 미확정 26개` / `12개 (유효하지 않은 위치 포함 9개)`가 기본 화면에 남는다. 티켓 clean의 사진 단위 안내1건·버튼2개는 양 엔진에서 행동 요구 예외로 분리했다. 내부 가로 스크롤에서 카드가 화면 밖에 놓이는 것은 관측됐다. `clippedWords`는 각각2/10/57/73/46/20이며 양 엔진에서 같지만, 이 수를 단어 중간 끊김이나 잘못된 말줄임 개수로 바꾸어 보고하지 않는다.

같은 사진 기준 **WebKit 대 Chrome** 비교다. 수치가 큰 쪽을 악화로 세며 지표별 양방향 수를 따로 기록한다.

| 지표 | Chrome 합계 / WebKit 합계 | 악화 사진 / 게임 | 개선 사진 / 게임 |
|---|---:|---:|---:|
| 행동 요구 | 0 / 0 | 0 / 0 | 0 / 0 |
| 단어 중간 끊김 | 0 / 0 | 0 / 0 | 0 / 0 |
| 종류값 제목 | 0 / 0 | 0 / 0 | 0 / 0 |
| 질문형 상태 | 2 / 2 | 0 / 0 | 0 / 0 |
| 칩 반복 | 9 / 9 | 0 / 0 | 0 / 0 |
| 비해당 미확인 | 0 / 0 | 0 / 0 | 0 / 0 |
| 이름 넘침 | 0 / 0 | 0 / 0 | 0 / 0 |
| 값 넘침 | 0 / 0 | 0 / 0 | 0 / 0 |
| 빈 면 | 5 / 5 | 0 / 0 | 0 / 0 |
| 칩 패딩 침범 | 0 / 0 | 0 / 0 | 0 / 0 |
| 페이지 높이 | 7654 / 7654 | 0 / 0 | 0 / 0 |

검사한 지표에서 엔진별 레이아웃 차이는 없고, 실물→편집기 터치 확인도12/12 통과했다. 전 픽셀·모든 문자열의 말줄임·실제 Safari 차이까지 같다고 주장하지 않는다. 호출 전 bc68514 합성 감사와 기존22조건 전후의 **지표별 악화·개선 사례/게임 수**는 [AUDIT.md](AUDIT.md)에 별도로 보존했다.

사진과 대표 캡처는 라이선스 미확인·개인 연구용 로컬 보관이며 Git에 넣지 않았다. 아래는 각 사진의 원결과 대표 캡처다.

| 사진 | Chrome 대표 | WebKit 대응 |
|---|---|---|
| ttr-clean | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/ttr-clean/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/ttr-clean/capture-WebKit.jpg) |
| ttr-occluded | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/ttr-occluded/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/ttr-occluded/capture-WebKit.jpg) |
| wings-clean | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/wings-clean/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/wings-clean/capture-WebKit.jpg) |
| wings-occluded | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/wings-occluded/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/wings-occluded/capture-WebKit.jpg) |
| king-clean | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/king-clean/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/king-clean/capture-WebKit.jpg) |
| king-oblique | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/king-oblique/capture-Chrome.jpg) | [캡처](/Users/jeonggyuju/KeepBoard-private/new-games-trial-20261117/live/king-oblique/capture-WebKit.jpg) |

## 3. 정정·저장·새로고침·재개

각 사진에서 Chrome이 실제 새 기록 생성→업로드→판독 job→결과 화면을 거쳤다. WebKit은 같은 저장 기록을 열었다. 각 엔진에서 원실물 1개의 수량을 기존 편집기로 바꾼 뒤 저장·새로고침·기존 재개 버튼을 실행했다. **저장 HTTP200·재개 HTTP200, 12/12 유지**다.

사진 정답을 고쳤다는 주장이 아니라 저장 경로의 의도적 수정 시험이다. 보통 수량1→2, 이후2→3이며 미상 수량의 `+`는 기존 동작대로0부터 시작했다. 원 physical piece ID·타 실물 값·raw receipt·evidence는 유지되고 snapshot이 추가됐다. assertion revision ID는 정상 갱신되므로 불변이라고 주장하지 않는다. 별도 실제 `.tap()` 편집 진입/닫기12건은 쓰기0·값 불변이다. 마지막 GET 확인에서도 사진별 job은 정확히1개씩이었다.

## 4. 다음 라운드 후보 — 이번에는 수정하지 않음

| 관측된 문제 | 원인 추정·다음 검토의 일반 범위 |
|---|---|
| 윙스팬 개인판·먹이통 구조 미확인 | INFERRED: leaf 실물 중심 계약/요청과 판·컨테이너 표현 사이 공백. 공통 구조 지원 범위를 검토할 수 있으나 이번 표본으로 자동 보충하지 않음. |
| 킹도미노 격자 유보·기본 화면 미확정 문구 | VERIFIED: 미등록 판 instance와 칸 연결0. INFERRED: 등록된 판/변형·기하 연결 경계와 진단 노출 정책을 공통으로 검토할 후보. |
| 윙스팬 American Avocet→Willet | VERIFIED: 같은 bbox의 이름 불일치. INFERRED: 작은 인쇄 글자·비슷한 새 그림 영향 가능. 일반적인 문자 근거·불확실성 처리를 검토할 후보이며 게임별 정답표 추가 근거로 쓰지 않음. |
| 킹도미노 이름·번호 미독 부담 | VERIFIED: 표본에서 이름 없는 그림 면/번호 반대 면. 계약 속성 의미·면별 적용성을 공식 자료로 검토할 후보. 사진 결과로 mask를 새로 만들지 않음. |
| 윙스팬 반복 칩5/4·빈 면4, 티켓 가림 빈 면1 | VERIFIED: 원결과 화면 지표. INFERRED: 미상 값·동일 분류·대표 면 구성의 공통 표시 한계 가능. 값 분포 억제나 게임별 화면 땜질은 하지 않음. |

봉인 메모 오류2건은 별도의 평가 한계다. 확인된 오류를 숨기거나 결과에 맞게 기준을 고치지 않았다.

## 5. 횟수·커밋·근거

- **유료 6/6**, 자동/수동 재판독0·추가 job0·배포0. 사용자가 제공한 키는 앱 내부 로딩에만 사용했고 내용을 열거나 출력하지 않았다.
- 호출 전 고정 커밋: `f3d4edf8b5ee597ee82e493ecb8a26de20834226`. 무료 게이트 문서: `262bc042a83e95048f0081cd05ef209203673742`. 결과 문서 커밋은 최종 응답에 기록하며 `git log -1 --format=%H -- docs/new-games-trial-20261117/RESULTS.md`로 확인할 수 있다.
- [검증·재현·도구 실패 구분](EVIDENCE.md), [공식 선언](DECLARATIONS.md), [사진 출처·봉인 SHA](seal-manifest.json), [호출 전 감사](AUDIT.md). 원측정·사진별48개 봉인 항목 채점·미독28개 근거는 지정 private 폴더에 보존했다.
