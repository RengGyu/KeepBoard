# 검증·원시 근거

**최초 전체 npm test는1,801/1,804 PASS, 실패2·취소0·skip1이었다.** `compact-parts.test.ts`의 동일 출처 marker 중복 가정과 `fastest-http.test.ts`의 마지막 job 저장/임시 폴더 삭제 경쟁을 보수했다. 제품 판독·저장 코드는 바꾸지 않았다. **최종 전체 npm test는1,803/1,804 PASS, 실패·취소0·브라우저전용skip1, 타입 포함 build exit0**이다.

| 검사 | 직접 확인 | 근거 |
|---|---|---|
| 전체 npm test | 1,803 PASS / 실패0 / skip1 | `npm-test-final.log` |
| npm run build | tsc --noEmit + Vite exit0 | `build-source-frozen.log` |
| 측정기 Node 직렬화 | PASS1 / browser skip1 | `metric-serialization-final.log` |
| 실제 Chrome DOM | 76/76 assertions | `metric-fixture-Chrome.json` |
| 같은 전후 앱 화면 | 35/35씩, 요청22+12 및 별도Calico1 | `before-v19/`, `after-v19/` |
| 고정 합성 감사 | 2,107사례·9지표 악화0 | `audit-comparison-final.json` |
| 고정 실제 응답 회귀 | 9/9, providerCalls0 | `fixed-after.json` |
| 실제 정정→저장→reload | 34/34, commit HTTP200 | `corrections/results.json` |
| 공통 복원 버튼→reload | 32/32, 전용native2는 버튼N/A | `corrections/resume-results.json` |
| 영역 제목 실제tap→원사진 | 12/12 | `area-title-tap-results.json` |
| 선택게임 실제 payload | 3/3 generated asset exact | `selected-payload-check.json` |
| 보호/원본/소스 SHA | 334/37/2,274 모두 변경0 | `preservation-final.json` |
| 기준 작업사본 SHA | 2,260 변경0 후 소유사본 정리 | `cleanup.json` |

위 상대 근거의 private root는 `/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117`다. 전체 원시 JSON·사진·키·캡처는 Git에 넣지 않았다. 빌드의 기존500kB chunk 경고는 남으며 빌드 실패가 아니다.

제품 동결 후 전체 재실행 중 측정기만 직접 DOM에서 보수했다. 마지막 측정기에 대해 Node 직렬화·Chrome76·같은35조건 전후·타입 포함 build를 다시 확인했다. 전체 제품 검사와 브라우저 전용 skip의 범위를 합쳐서 설명하며, Node skip을 실제 브라우저 통과라고 쓰지 않는다. 측정기 보수 과정의 `display:contents` 누락, 비활성 clamp 오인, Chrome의 computed display 정규화는 [정의와 한계](METRIC_DEFINITION.md)에 기록했다. 수치가 나빠지지 않게 fixture나 원본 사실을 바꾸지 않았다.

같은 함수 **v1.9**를 기준a6ba62d와 변경 제품의 실제 createApp + Vite 경로에 주입했다. 기존11사진×Chrome portrait/landscape22조건, 개발용6사진×Chrome/WebKit12조건, 이전봉인Calico1조건이다. 양쪽70장씩 첫 두 화면을 보존했다. 정답36사실과 qualified 후보/분모는 이전 고정 자료 그대로이며 색은 같은 속성·exact literal·실제 CSS 일치일 때만 노출 근거다. 유료/외부 fetch는 검수 서버에서 차단했고 읽기 측정의 쓰기 시도0·앱 오류0이다. 별도로 검수용 HMR 연결 잡음은 양쪽35건씩 원시에 유지했다.

정정은 복사 기록에서 한 실물의 기존 color/quantity 편집으로 실행했다. 저장 후 선택 실물만 변경되고 다른 실물·물리ID·receipt 집합·evidence를 유지하며 snapshot이 추가됐다. 재개에서는 저장값/receipt/evidence가 같았으며 새 analysis job 요청은0이다. 원사진·봉인메모·원응답·사용자4317은 건드리지 않았다.

2026-11-18 사용자 결정에 따라 이동판 경계 일부 노출은 별도 집계하고 배치를 유지한다. 고정/자체 잘림0과 이동판35+58부분 노출을 혼동하지 않는다. 초기 viewport 부분 노출도 별도로 보고하며 전부 화면 밖인 reachable 요소와 구분했다. DOM Range는 glyph 픽셀·가림·둥근 모서리·clip-path를 완전히 보증하지 않는다. 이번35조건에는 native form 텍스트 단위가 양쪽0이며 CSS 생성문자는 영역 제목 장식`›`86개다. 이 생성 glyph는 Range 판정 밖이고 host scroll/client 검사는 유지한다. 실제 iPhone Safari와 새 사진 정확도는 미검증이다.

소유 listener58195/58196과 기준worktree만 정리했다. 기존 미추적7파일은 stage하지 않는다. `artifact-inventory.json`의 240파일 목록과 SHA를 별도 보존했고 그 목록 SHA는 `dca0cf02562ee09c2367ee237085a6fbc239b07a897ea627d4969acb4158142d`다.

| 주요 고정 자료 | SHA256 |
|---|---|
| 최종 측정 도구 | `b9d6b71042d68e6b32351da733a37983d0f7522a8b4f0e658b75124b5ac32968` |
| 전체 테스트 로그 | `e6722047f7e5b8a83343c8aa17d1b95cd8bdbb3a1d5abb47c41e451b0e1b8738` |
| 빌드 로그 | `28f1dcfac3fc737112edab35b53669ece1dc15da9e97e70f24fc9975cdafc113` |
| 소스2,274핀 목록 | `01d1a32f6d546932fe864c915070059c10841220bb5d8ef0d5528aa1b2745c7c` |
| 동일 감사 caseSHA | `c0a2180740e144947083ef7a6ef14966ca66881b9911b29d2cb668f03edc8411` |

재현 명령은 아래와 같다. 실제 DOM·화면/저장 검수는 private runner와 고정 입력/manifest를 사용하며 provider는 차단한다.

```sh
npm test
```

```sh
npm run build
```
