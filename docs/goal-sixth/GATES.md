# 6회차 감독 재검증

**최종 제품 4a1ac9e에서 전체 테스트 299파일·1,943/1,943 통과, 실패·취소·건너뜀 0건, 빌드 종료 0이었다.** 중간 전체 실행에서 관측한 실패는 아래 두 실행의 1건과 2건이다. 최종 시험은 같은 제품 소스와 기존 검증 자료를 사용한 분리 복사본에서 실행했다. 원문은 gates/delivery/npm-test.log 및 build.log다.

120/120팩에서 정상 저장 버튼 한 번에 저장 1건과 판독 작업 1건이 생성됐다. 정정·저장·새로고침·재개 34/34조건, 고정 회귀 7게임, 두 합성 감사, 감독의 브라우저 재측정과 실사진 정상 저장 4건을 별도로 확인했다. 120팩 검사는 제공자 호출 전에 가로채므로 유료 호출은 0회다. 원자료는 gates/delivery/save-120/results.json, gates/delivery/ui/corrections/results.json, gates/fixed-delivery에 있다. 최종 검산 원장 supervisor/delivery-verified.json의 SHA-256은 99912571c1e7c4d81a9beee0552a1b13a027b80d9253b5fb5c7ce536d2c48530이다.

최초 A 전체 테스트는 격리 복제본에 기존 근거 파일 하나가 없어 1건 실패한 뒤 중단했다. 실패한 단언은 120팩의 의미 선언과 원출처 SHA 일치였다. 원래 저장소의 같은 근거 파일을 연결하고 같은 단언을 유지한 채 해당 파일 3/3, A 제품 전체 1,942/1,942, 빌드를 통과했다. 실패 로그도 보존했다. 원자료는 `/Users/jeonggyuju/KeepBoard-private/goal-sixth` 아래 경로다.

중간 제품 ebf5097의 첫 병렬 실행도 중단됐다. TAP에 배경 작업 완료 상태와 카탄 저장·가져오기의 실패가 각 1건 남았고, 실행기가 종료 상태를 기록할 때 파일시스템에서 ENOSPC를 반환했다. 각 단언의 내부 원인이 모두 디스크 부족이었는지는 확정하지 않았다. 같은 시점에 끊긴 화면 측정은 제외했다. 수정 전후 측정 JSON 중 새로 생성한 파생 파일만 SHA를 확인하면서 APFS 투명 압축했고, 독립 출력 폴더에서 검사 순서를 바꿔 재실행했다. 원응답·사진·봉인·기존 작업 트리는 그대로 보존했다. 오류 원문은 gates/release/npm-test.log 및 supervisor/release-gates.log에 남았다.

| 검사 | 대상과 판정 | 원자료 |
|---|---|---|
| 초기 환경 실패 | 격리본 기존 파일 누락 1건 | gates/angles/npm-test.log, supervisor/fixture-recovery.tap |
| A 전체 | c2b0179, npm test 1,942/1,942, build 종료 0 | gates/angles-verified |
| A 재생 | 원문 123개, 공간 응답 59개, 기존 판 18개 회귀 0. 새 칸 주소 50/50개를 원사진·원 실물과 대조 | supervisor/replay-final-02, supervisor/splendor-geometric-check.json |
| A 경계와 저장 | 음수·−0·360·359.999·양 끝·구간 밖·비유한 값, 수동 정정값과 원 receipt, HTTP 저장·새로고침에 해당하는 재조회·재개 | tests/angle-normalization.test.ts, tests/angle-persistence-api.test.ts, supervisor/focused-angles.tap, supervisor/manual-ui.tap |
| D 브라우저 검사 | 각 엔진 120개 단언. 5회차 가로 6조건의 수정 전후 재측정 | supervisor/D-browser-result.json, supervisor/D-landscape.json |
| B 유료 검산 | 두 단계 모두 HTTP 200, 앱 저장 receipt에 원응답 유지, 두 버전의 같은 high 요청 본문 SHA 재현. 두 채점 32/32문항 판정 일치 | supervisor/B-unmasked-verification.json |
| 7개 고정 회귀의 판정 단위 | 아줄·사그라다·하나비의 이전 정답 칸 연결 각각 25·15·5개, 코드네임 점유 25칸. 루미큐브 17그룹·원 실물 58개, 마치코로 원 실물 40개, 젝스님트 4줄·20장 | gates/fixed-final/fixed-after.json, gates/fixed-final/saved-displays.json |

## 합성 계약 표시 감사

원래 고정 계획 2,107사례와 현재 선언 전체를 다시 구성한 2,109사례, 117개 계약을 별도로 비교했다. 아래는 A 적용 전후의 각 계획 결과다. 동일 원 실물·이름·값을 그리는 합성 검사는 실제 사진 판독률을 측정하지 않는다.

| 지표 | 고정 계획 악화 사례/게임 | 고정 개선 사례/게임 | 현재 계획 악화 사례/게임 | 현재 개선 사례/게임 |
|---|---:|---:|---:|---:|
| 알고 있는 값이 모두 표시에서 빠짐 | 0/0 | 0/0 | 0/0 | 0/0 |
| 값이 있는데 면이 빔 | 0/0 | 0/0 | 0/0 | 0/0 |
| 이름 미확인만 표시 | 0/0 | 0/0 | 0/0 | 0/0 |
| 뒷면을 미확인으로 표시 | 0/0 | 0/0 | 0/0 | 0/0 |
| 선언 식별값이 제목에서 빠짐 | 0/0 | 0/0 | 0/0 | 0/0 |
| 비해당을 미확인으로 표시 | 0/0 | 0/0 | 0/0 | 0/0 |
| 식별값이 있는데 종류명을 표시 | 0/0 | 0/0 | 0/0 | 0/0 |
| 식별값 없는 종류에 이름 미확인 표시 | 0/0 | 0/0 | 0/0 | 0/0 |
| 구성부에서 아는 값이 빠짐 | 0/0 | 0/0 | 0/0 | 0/0 |

카드 이름 표시 첫 제품 4d320e9의 전체 테스트는 1,943/1,943, 실패·취소·건너뜀 0, 빌드 종료 0이었다. 같은 제품에서 120팩 저장 버튼 120/120, 정정 후 저장·새로고침·재개 34/34와 고정 표시 회귀를 감독이 재실행했다. A→4d320e9 두 합성 계획의 모든 지표도 위 표와 같았다. 해당 단계 원자료는 gates/final, gates/final-audit, gates/fixed-final이다.

최종 제품 4a1ac9e에서도 직전 제품 ebf5097과 같은 합성 계획을 각각 다시 비교했다. 위 9개 지표 모두 두 계획에서 개선 0사례/0게임, 악화 0사례/0게임이었다. 원래 계획과 현재 계획의 차이는 표본 구성 2건이다. 근거는 gates/delivery/audit/original-comparison.json, current-comparison.json이다.

## 화면과 정상 저장의 독립 재실행

4a1ac9e에서 감독이 역사적 56조건 중 16조건과 실사진 4조건을 별도 실행했다. 원 입력·방향·엔진이 같은 20/20조건에서 작업자 측정과 감독 측정의 비교 대상 수치가 일치했다. 이 표본에서 따로 만든 전후 캡처 80장도 확인했다. 조건·대조값은 supervisor/delivery-crosscheck.json에 있으며, 캡처 검산표 supervisor/delivery-captures.json의 SHA-256은 68a4d797ba9ae680f5620419aa9e6df1b15e241f5ee75d99f0450dabca157bd9다. [전체 64조건 전후 및 33개 지표](SCREENS.md)

감독의 두 엔진 실사진 재생은 윙스팬·오를레앙의 같은 high 원응답을 사용했다. 정상 저장 후 원본과 정규화한 저장 상태는 4/4회 일치했다. 완료 직후의 순간 캡처와 화면이 안정된 뒤 저장본을 다시 연 캡처는 구분했다. 윙스팬 WebKit은 두 제품 모두 최초 완료 캡처에서 지정 복원 대상 2/8개, Chrome은 7/8개였다. WebKit에서는 보드 자산이 준비되기 전의 실물 목록이 보였다. 실물과 연결된 전체 카드명 1→5/5는 안정된 저장본에서 측정한 값이다. 근거는 supervisor/ui/completion-final/comparison.json, supervisor/ui/C-wingspan-save-completion.jpg다.

최종 제품에서 수동 정정 → 저장 → 새로고침 → 재개도 34/34조건을 통과했다. 두 브라우저에서 각 조건의 정정된 실물·속성·값을 재개한 뒤 확인했다. 원자료는 gates/delivery/ui/corrections/results.json 및 같은 폴더의 조건별 전후 기록이다.

## 휴대폰 서버

시작과 마감 점검에서 포트 4317의 PID는 21255였고, 기존 제공 파일 1,490개의 SHA도 모두 같았다. 실제 iPhone 시험은 하지 않았다. Mac의 현재 Wi-Fi 주소가 192.168.0.14인 상태에서 서버는 192.168.0.18:4317에 묶여 있다. 감독이 Mac에서 QR의 호스트명, 현재 IP, 기존 IP로 접속했을 때 HTTP 응답을 받지 못했다. 지시대로 기존 서버의 바인딩과 프로세스를 유지했다. 근거는 supervisor/phone-initial.json, supervisor/phone-final.json이다.
