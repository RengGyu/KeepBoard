# 근거·재현

기준 커밋 `bc68514997b79299a527a95099464d5808b06aae`. 큰 로그·JSON·캡처·소스 SHA는 `/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117`(이하 R)에 있다. 실제 `.keepboard` 설정과 키는 읽거나 출력하지 않았다. 기존 미추적7파일은 그대로 둔다.

- `before/metrics.json`, `after/metrics.json`: 같은 함수v1.4·동일 원저장본22조건. 각 raw JSON과 JPEG44개, comparison.html 포함.
- `verification.json`, `capture-inventory.json`, `original-sessions-verification.json`: 소스23핀/보호334/원저장본 양쪽서버22검사 불변·JPEG44개 SHA·전체마감 요약. `padding-verification.json`은22조건28칩의 카드 content box 경계 밖0을 기록한다.
- `display-metadata.json`: 이전 UI 배지의 정확 qualified 속성 ID와 현재값에 따른 새 선언 비해당 ID. 저장본은 현재값만 공급하고 정책 근거가 아니다.
- `audit/plan.json`, `audit/before.json`, `audit/accepted.json`: 같은2107caseSHA; before/after selector 소스 SHA. `audit-comparison.json`은 모든 사례 변화와 정보가 줄어든 미선언 사례도 보존한다. 중간 after/final은 최종 근거와 별도로 둔다.
- `full-tests.log`, `full-tests-exit.json`: 전체1785,1784pass,0fail/취소,1browser skip, exit0. `build.log`, `build-exit.json`: 타입 포함 build exit0. `full-test-source-before.json`과 마지막 소스 비교로 혼합 검증을 막았다.
- `ui-focused-pass.log`: UI/감사41/41. 선언/선택 로딩12/12는 worker의 `declarations.md`와 연결 private 로그에 있다.
- `metric-fixture-headless.json`: 실제 Chrome23 DOM/Range 검사. Node의 브라우저 전용 skip과 별도 근거다.
- `correction-steps.json`, `corrections/*-result.json`:22개 실제 UI 정정→저장→reload의 정확1개 변경·타 ID/receipt/evidence 유지·snapshot 추가. `correction-ui.log`의 전환 오류 중단은 `correction-ui-resumed.log`와 API 상태 검증으로 이어갔다.
- `fixed-before.json`, `fixed-after.json`, `saved-displays.json`: 기존 고정 재생·원 ID/규칙값/미확정 상태 보존. `protected.json`의334개와 원11입력 SHA 불변을 확인한다.
- 실제 제품+Vite 검수 서버는 기존 `docs/minimal-interaction-ui-20261116/supervisor/serve-review.mts`를 재사용하여 두 격리 저장소와 disabled provider/외부 fetch로 실행했다. before58186/after58187. startup manifest의0카운터를 동적 호출 telemetry로 주장하지 않는다. 이번 작업은 새 판독을 호출하지 않았다.
- 브라우저 도구 대기가 멈춘 뒤 별도 Chrome157 headless 프로필/CDP(58286)에서 전체22조건을 다시 캡처했다. 기존 사용자 브라우저나 운영 기록은 수정하지 않았다. 실제 iPhone Safari/새 사진 정확도는 미검증이다.

선언 재생성(기존 판독 파일은 쓰지 않음):

```sh
python3 tools/readouts/generate.py --presentation-only
```

전체 마감:

```sh
npm test
```

```sh
npm run build
```

감사는 private 출력 디렉터리를 만들어 변경 전 prepare/run 후 같은 계획으로 변경 후 run한다. 기존 결과를 덮지 않는 명령이다.

```sh
node --import tsx tools/compact-face-audit.ts prepare PRIVATE_OUTPUT
```

```sh
node --import tsx tools/compact-face-audit.ts run PRIVATE_OUTPUT before
```

```sh
node --import tsx tools/compact-face-audit.ts run PRIVATE_OUTPUT accepted
```

공식 보강 근거: [Drei Magier 기본40829 규칙서](https://www.dreimagier.de/files/Onlinespiele/Produkte/40829%20-%20Kakerlakenpoker/40829_Kakerlakenpoker_DE_GB_FR_IT.pdf)의 영어 구성물 p9는 생물 카드와 주장 구분을 뒷받침한다. [Pandasaurus 마치코로 페이지](https://pandasaurusgames.com/products/machi-koro)의 Rulebook 링크로 받은 기본판 PDF p3에는 시설과 랜드마크의 카드 요소가 따로 표시되며, 활성화 숫자는 시설 쪽 요소다. 정확한 파일과 추출문은 R/official에 보존했다. 나머지 초안은 기존 계약·작성 profile과 원 source_refs를 근거로 하며 공식 자료의 신규 전수 재검증으로 표현하지 않는다.

마감 상태: 소유 검수 서버2개·별도Chrome·소유MCP탭을 종료했다(`R/cleanup.json`). 이번 변경은 미커밋 작업트리에 있으며 기존7미추적 파일은 보존했다.
