# 윙스팬 완료 화면의 측정 시점

**VERIFIED:** 같은 윙스팬 사진 1장·같은 보관 high 응답을 기준 `49bce6f`, 6회차 제품 `4a1ac9e`, 최종 UI 후보 `b7f7ec7`에서 WebKit 새 프로세스 각 3회로 저장했다. **아홉 번 모두 첫 DOM·첫 paint는 2/8, 자산과 화면이 안정된 뒤에는 7/8**이었다. 이 입력의 완료 화면 노출 차이를 제품 회귀로 판정할 근거는 없고, 같은 제품에서도 캡처 시점에 따라 2와 7이 갈린다. 다른 사진·게임이나 속도 동등성을 입증한 결과는 아니다.

| 같은 윙스팬 사진 1장 | 첫 DOM | 첫 paint | 기존 캡처에 가까운 paint | 명시한 안정 시점 |
|---|---:|---:|---|---|
| 5회차 기준·변경 각각 | 2/8 | 2/8 | 7/8 | 당시 미계측 |
| 6회차 기준·최종 각각 | 2/8 | 2/8 | 2/8 | 당시 미계측 |
| 이번 기준 `49bce6f` 3회 | 매번 2/8 | 매번 2/8 | 2/8, 2/8, 7/8 | 매번 7/8 |
| 이번 6회차 `4a1ac9e` 3회 | 매번 2/8 | 매번 2/8 | 7/8, 2/8, 2/8 | 매번 7/8 |
| 이번 최종 UI `b7f7ec7` 3회 | 매번 2/8 | 매번 2/8 | 2/8, 2/8, 7/8 | 매번 7/8 |

각 시각은 실제 저장 클릭부터의 ms다. 첫 paint는 rAF 관측 기회이며 하드웨어 화면 출력을 뜻하지 않는다. 자산 확인은 최초 내부 decode 시각이 아니라 기존 캡처 이후 확인한 상한이다.

| 제품·반복 | 첫 DOM ms | 첫 paint ms | 자산 확인 ms | 안정 ms |
|---|---:|---:|---:|---:|
| `49bce6f` · 1 | 1952 | 2222 | 4675 | 6032 |
| `49bce6f` · 2 | 2962 | 3212 | 5610 | 6954 |
| `49bce6f` · 3 | 2104 | 2359 | 4932 | 6329 |
| `4a1ac9e` · 1 | 3055 | 3402 | 6752 | 8358 |
| `4a1ac9e` · 2 | 3116 | 3369 | 5740 | 7301 |
| `4a1ac9e` · 3 | 2954 | 3219 | 6457 | 7986 |
| `b7f7ec7` · 1 | 3443 | 3689 | 6092 | 8143 |
| `b7f7ec7` · 2 | 2965 | 3211 | 5751 | 7514 |
| `b7f7ec7` · 3 | 2120 | 2425 | 4936 | 7195 |

안정 시점은 사용하는 게임 이미지의 디코드, 진행 중인 게임 이미지 요청 종료 후 1초, 폰트 로딩 완료, 화면 요소와 스크롤 위치가 250ms 간격으로 4회 연속 같아진 때다. 노출 개수 자체는 안정 조건에 포함하지 않았다. 기존 `run-repeat.py`, `completion.mjs`, 관측기와 입력은 변경하지 않았고 WebKit 390×844·DPR3, 보관 응답의 제어 지연 500ms, 저장 이후 스크롤 없음으로 동일 실행했다. 제공자 지연 시험은 아니다. 각 제품을 별도 팔로 순차 실행했고 팔 순서는 기준→6회차→최종이어서 시각·부하를 교차 통제한 속도 비교가 아니다.

추가 여섯 실행은 첫 paint 이후 매번 자산 응답 218개가 더 끝났고 마지막 응답은 +1,152~1,925ms였다. 기준 세 번은 +1,215~1,398ms였다. 특정 자산·해시 검증·React commit 중 무엇이 지연을 결정하는지는 분리하지 않았다. 관측기 SHA는 과거와 동일한 `da95133709f07e550c8acf6393d05dd9168b8cf1f4e08506c5ce560fd18c6fdc`다.

추가 두 제품의 안정 캡처 여섯 장을 직접 확인했다. 모두 서식지판·새·알이 나타난 화면이었다. 각 첫 반복의 초기 캡처에는 재구성 대기 중의 실물 목록이 있었다. 특히 6회차 첫 반복의 초기 캡처는 목록인데 그 캡처에 가까운 이후 paint 기록은 7/8이었다. 스크린샷과 DOM 관측은 정확히 같은 순간이라는 보장이 없으므로 둘을 대체하지 않는다. 안정 시점의 7개는 chickadee, downy, chipping, kinglet, pileated, green-egg, downy-right-egg이며 grain-bottom은 가시성 문턱을 넘지 못했다. 저장 상태 누락이나 전체 사진의 복원 성공률을 뜻하지 않는다.

제품간 `normalized-records.json` 전체 SHA는 다르다. 전수 diff는 witnesses.raw/taskId에만 있었고 요청 task hash 및 생성된 scan ID를 포함했다. 본문 records는 9/9 exact 동일했고 witness의 canonical 원관측 주소·basis·path·namespace도 9/9 동일했다. 원 출처 ID를 지우거나 원SHA 동등으로 보고하지 않았다. 최초 task-prefix만 치환한 검산의 불일치도 `record-equivalence.json`으로 보존하고, 별도 `saved-content-comparison.json`에 정확한 비교 범위를 기록했다.

실제 소스는 6회차 503개, 최종 504개 파일이 각 지정 커밋과 SHA 일치했고 실행 종료 후 변경 0개였다. 각 팔의 제공 dist 전체 SHA는 pins.json에 있다. 제공자·외부 호출과 앱 오류는 추가 6회 모두 0건이다. 사진 SHA는 `e6132bb9897d5492733384362f001a70e265cd321198e7117145ea7bb4b3105c`, native SHA는 `9c9ec56a6dc4c9743a68962a1205e89b472c2c817db077927ed83017730c1aef`다.

매 반복의 실제 여유량을 기록했고 시작 10GiB 미만 실행은 없었다. 아래 종료 값은 임시 저장소 삭제 전이며, 병행 작업의 삭제·생성도 반영되므로 이 실행만의 디스크 사용량은 아니다.

| 추가 제품·반복 | 시작 GiB | 종료 GiB | 새 임시 저장소 정리 후 GiB |
|---|---:|---:|---:|
| `4a1ac9e` · 1 | 10.938 | 11.779 | 11.792 |
| `4a1ac9e` · 2 | 11.792 | 14.947 | 14.959 |
| `4a1ac9e` · 3 | 14.959 | 13.792 | 13.803 |
| `b7f7ec7` · 1 | 13.066 | 12.797 | 12.808 |
| `b7f7ec7` · 2 | 12.808 | 12.724 | 12.735 |
| `b7f7ec7` · 3 | 12.735 | 12.665 | 12.676 |

새 임시 app-store는 종료 뒤 파일 SHA를 남겨 삭제했고 원자료·JPEG는 보존했다. 새 두 팔의 큰 JSON 68개는 원SHA·gzip SHA·해제 exact 검증 뒤 무손실 gzip으로 보관했다. 이전 증거는 변경하지 않았다. 제품 소스·설정·키를 수정하지 않았다.

원자료 루트는 `/Users/jeonggyuju/KeepBoard-private/goal-seventh/timing`이다. 추가 결과는 `sixth-4a1ac9e`, `final-b7f7ec7`; 전체 9회 요약은 `product-comparison/summary.json`, 저장 내용 비교는 `product-comparison/saved-content-comparison.json`, 제품 소스 핀은 `product-source-pins.json`과 `source-after-check.json`이다. 각 반복의 `fixtures/completion/real-wingspan-WebKit/{actual-completion,stable-completion}.jpg`와 common-gates/observer 원문을 함께 대조한다. 기존 자료는 `before-summary.json`, `before-resource-evidence.json`, `common-prior-comparison.json`에 유지했다. `product-evidence-manifest.json`에 추가 파일 SHA를 묶었다.

새 출력 이름으로 재실행하며 기존 팔은 덮어쓰지 않는다. 58941이 비어 있어야 하고 각 명령은 space.py의 10GiB 게이트를 통과해야 한다.

```sh
python3 /Users/jeonggyuju/KeepBoard-private/goal-seventh/resume/space.py timing-review-sixth python3 /Users/jeonggyuju/KeepBoard-private/goal-seventh/timing/runners/run-repeat.py --repo /Users/jeonggyuju/KeepBoard-private/goal-sixth/supervisor/delivery-source --revision 4a1ac9e1a09b0d4eb921ee42c1ae98e9041b25f1 --arm review-sixth-01 --repetitions 3 --port 58941
python3 /Users/jeonggyuju/KeepBoard-private/goal-seventh/resume/space.py timing-review-final python3 /Users/jeonggyuju/KeepBoard-private/goal-seventh/timing/runners/run-repeat.py --repo /Users/jeonggyuju/KeepBoard-private/goal-seventh/resume/candidate-source --revision b7f7ec7460303ff9ba9a2d6aaf505b96ea29ff9a --arm review-final-01 --repetitions 3 --port 58941
python3 /Users/jeonggyuju/KeepBoard-private/goal-seventh/timing/analyze-products.py --sixth-arm review-sixth-01 --final-arm review-final-01 --out /Users/jeonggyuju/KeepBoard-private/goal-seventh/timing/review-comparison-01
```
