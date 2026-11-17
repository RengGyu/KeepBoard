# 검증과 재현 근거

**중간 전체 실행의 실패:** `capture-area headings do not assert the role of mixed or unconfirmed groups` 및 `area numbering follows shared panel order…`, `generated scene headings resolve declared area labels…` 총3검사. 영역 제목의 새 버튼 자식 구조를 검사 helper가 읽지 못했다. visible 자식 텍스트를 재귀로 읽도록 고친 뒤 관련16/16 및 전체를 처음부터 재실행했다. 실패를 확인한 첫 실행은 중단했으며, 다음 완료한 전수는1,796/1,799 PASS·실패2·skip1이었다. 남은 같은 가정 두 곳도 고친 뒤 네 관련 파일45/45와 전체를 재실행했다. 최종 CSS/측정기 변경 전 중단한 두 실행은 완료 근거에 쓰지 않는다. 원 로그는 private에 보존했다.

| 최종 검사 | 확인 결과 |
|---|---|
| 전체 npm test | 1798/1799 PASS · 실패/취소0 · 브라우저 전용 skip1 |
| npm run build | exit0, TypeScript 포함. 기존500kB chunk 경고만 남음 |
| 실제 Chrome 측정 도구 fixture |46/46; Node의 브라우저 전용 skip과 분리 |
| 선언·클라이언트 |13/13; 두 번 재생성 byte 동일, exact pack/version/game/edition/sourceSHA/schema 경계 유지 |
| selector/parts/미선언 |관련13/13; 미선언392×5=1,960 oracle 경우 유지 |
| 영역/부분 면·원 선택 |22/22; parts2일 때 실제128×96 면과 하나의 원 qualified hitbox |
| 제목 구조·순서·중립성 포함 관련4파일 |45/45 |
| 동일 합성 감사 |2,107사례, caseSHA 동일; 모든 지표 악화0 |
| 화면 |기존22 + 새12 + 이전 봉인 Calico1 =35조건 전후; v1.7 동일 함수 |
| 정정→저장→새로고침 |34/34, HTTP200, 원 ID와 타 실물/receipt/evidence 유지·snapshot 추가 |
| 공통 저장 기록 복원→새로고침 |32/32. 해당 버튼 없는 전용 Rummikub2조건은 별도 N/A |
| 영역 제목 실제 터치→원사진→닫기 |새12조건 모두 정확한 원사진·추가쓰기0 |
| 고정 재생 |9/9; Azu25/SG15/Han5/Code25 기존 성공 칸·native58개/확정17묶음 유지 |
| 보호/원본 |334/334 동일. 이번 baseline542핀 중 표시 선언/화면/도구/정책의 의도된 차이는 pin-check로 명시 |
| 최종 소스 |2,259파일 SHA가 마지막 전체검사 시작부터 마감까지 동일 |

실제 제품 `createApp`·Vite와 임시 Store의 원 저장본 복사본을 썼다. 기준 커밋은 별도 작업 사본으로 열었다. provider/외부 fetch를 차단했고 판독 job POST0이다. 기존 원 기록과 새6응답은 SHA 그대로이며 사용자 키·`.keepboard`를 열거나 출력하지 않았다. 사진·키·큰 원시자료는 Git에 넣지 않는다. 테스트 전용 제품 흐름을 추가하지 않았다.

측정·저장 도구의 알려진 문제는 제품 실패와 구분한다. 최초 검수 helper의 native rack 누락/GET job 조회 오계수, WebKit150ms 고정대기, 닫힌 상세 안의 복원 버튼 탐색을 보수했다. 복원 검사는 실제 버튼을 연 뒤32조건을 별도로 검증했고, 저장34조건과 섞어 주장하지 않는다. 각 개발 페이지에서 기존 Vite `WebSocket closed without opened.`(WebKit은 `Error:` 접두 포함)1건은 원시 보존·별도 분류했으며 그 밖의 제품 pageerror는0이다. WebKit은 Playwright iPhone13 근사390×844/DSF3, 실제 iPhone Safari 인증은 아니다.

측정기는 초기에 두 부분 중 첫 이름만 보아 ‘첫 부분 미상+둘째 부분 known’을 빈 면으로 잘못 셌다. v1.7은 보이는 선언 부분의 알려진 이름도 기록한다. unknown 부분만인 fixture는 계속 빈 면이며 core/geometry 규칙을 완화하지 않았다. 색 바인딩 보정은 [MEASUREMENT.md](MEASUREMENT.md)에 정의했고 원 봉인/초기 strict 계열을 보존했다. 전후35조건을 v1.7로 모두 다시 실행했다. Chrome/WebKit 최종 새6사진의 고정 지표는 동일하고, 중간 칩 반복 변동은 원시자료로 남겼다.

## private 근거

루트: `/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117`

- `before-final-v17/`, `after-final-v17/`:35개 요약·원시JSON·첫두화면 캡처 각각70장
- `core-facts-frozen.json`, `core-facts-color-corrected.json`:기존36사실과 색 대안의 한정된 파생 규칙
- `audit/{plan,before,final}.json`, `audit-comparison-final.json`:고정 입력·SSR·양방향 비교
- `corrections/results.json`, `corrections/resume-results.json`:정정/복원 원 상태와 검증 결과
- `npm-test-final.log`, `build-post-heading.log`, `gameplay-heading-regression.log`, `metric-fixture-final.log`, `fixed-replay.log`
- `source-final-pins.json`, `pin-check.json`, `fixed-before.json`, `fixed-after.json`
- `measure.mjs`, `export-metadata.mts`, `amend-core-color.mts`, `save-reload.mjs`, `resume-only.mjs`:재현용 도구

source-final-pins SHA256: `d10c9d5566429358b6d8e054ed4a607fdee27d51c65530e7c511ea06eff0fa9e`

측정기 SHA256: `fa88ebd1520cf8da83e18bc59b538b8144526636a4fb0ff376856cac225ec806`

소유 검수 서버58193/58194와 브라우저를 종료했고 기준 작업 사본을 정리했다. 사용자 서버4317과 기존 미추적7파일은 보존했다.

출시·새사진 인식 정확도 검증은 아니다. 이미 본6응답의 개선만으로 일반화를 판정하지 않는다. 다음 유료 실사용 라운드는 다른 새 게임·새 사진을 별도로 고정해야 한다.
