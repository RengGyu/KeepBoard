# P5 → goal-third 일반 high 요청·출력 크기 분해

**VERIFIED:** 실제 요청12개와 저장된 제공자 최초 응답12개를 대조했다. P5 Terra/high6건(패치워크·스몰월드·스톤에이지 각2장), goal-third 일반 단독 Terra/high6건(타이니 타운·블로커스·킹 오브 도쿄 각2장)이다. Luna/medium/low, 병렬 high, 관계 전용 사진은 제외했다. 전부 기존 v7이며 유료 호출·제품 변경은0이다.

입력 토큰 중앙값3,874→6,398.5, 출력5,210→7,753, 추론3,322.5→3,743은 **제공자가 반환한 실제 usage**다. 아래 항목별 바이트는 원 JSON 구간에서 직접 세었으며 토큰으로 추정 환산하지 않았다. 원장 공개 CALLS.csv12행도 원본문 크기·입출력·추론 토큰과 일치했다.

## 무엇이 달라졌는가

P5는6건 중 패치워크2건만 ordinary spatial이 있었고 나머지4건에는 없었다. goal-third 일반군6건에는 모두 ordinary spatial이 있었다. 등록 stateTemplate은12건 모두 없다. 같은 공간 지시문은8건에서4,166 UTF-8바이트로 동일했고 공간 schema subtree도8건 모두3,619바이트다. 단순한 시간 경과에 따른 프롬프트 증가로 볼 수 없다. 게임·사진·출력 및 공간 계약 유무가 함께 바뀐 비교다.

| 실제 지표 | P5 high6 중앙값 | goal-third 일반 단독 high6 중앙값 |
|---|---:|---:|
| 입력 토큰 | 3,874 | 6,398.5 |
| 출력 토큰(추론 포함) | 5,210 | 7,753 |
| 추론 토큰(출력의 부분집합) | 3,322.5 | 3,743 |
| 비추론 출력 토큰(출력−추론) | 1,625.5 | 3,936 |
| 프롬프트 UTF-8바이트 | 6,667 | 12,667 |
| schema바이트 | 907 | 4,537 |
| 이미지 원바이트 | 223,786.5 | 522,649 |
| 반환 실물 행 | 20 | 29 |

## 겹치지 않는 입력 분해

요청 JSON의 실제 wire 바이트를 다음7개로 배타 분할했다. 숫자는 호출당 **평균**이며 합이 전체 요청 평균과 일치한다. 프롬프트 안의 JSON 이스케이프도 해당 프롬프트 항목에 포함했다. schema는 전체 schema subtree, 이미지는 실제 base64+data URI 문자열이다. decoded 이미지 원바이트는 진단용 별도 값이며 여기에 더하지 않는다.

| 요청 실제 wire 항목 | P5 평균B | goal-third 평균B |
|---|---:|---:|
| 게임 구성물·속성·공개 영역 선언 | 2,754 | 2,501 |
| 공통 실물·값 판독 지시 | 3,738 | 3,792 |
| 공간 공통 지시+게임 지시+주소 계약 | 2,990.33 | 7,928.33 |
| 등록 stateTemplate | 0 | 0 |
| 응답 schema 전체 | 2,106.33 | 4,529.33 |
| 이미지 base64+URI | 340,983 | 833,603 |
| 나머지 JSON·model·reasoning·stream 등 | 347 | 347 |
| 전체 | 352,918.67 | 852,700.67 |

프롬프트를 decoded UTF-8로 따로 보면 게임 선언 평균2,475→2,260B, 공간 공통 지시1,388.67→4,166B, 게임 공간 지시99.67→260B, 공간 주소 계약1,381.33→3,230.33B, 공통 실물/값3,726.33→3,779B다. 이 표는 위 wire 표와 표현 계층이 달라 서로 합산하지 않는다.

동일 게임의 두 사진씩6쌍은 **image_url만 제외한 요청 전체가 정확히 동일**했다. 패치워크 두800×600사진은 이미지154,888/194,699B인데 입력은둘다4,710토큰이었다. 스몰월드는 이미지337,042B인1080×1080이3,125토큰,252,874B인1067×1600이3,778토큰이었다. 이미지 파일 바이트만으로 토큰을 환산할 수 없다. 이 쌍에서의 입력 토큰 차이는 이미지 입력 변화에 따른 실제 합계 차이까지 확인할 수 있으며, 이미지의 절대 토큰 수·제공자 내부 처리시간은 분리되지 않는다.

## 겹치지 않는 출력 분해

제공자 output_text의 실제 UTF-8 원문을 items 필드값(k/b/f/q/u/a/x/ar), items JSON 키·컨테이너, spatial의 boardInstances/placements/relations/cellStates/버전과 그 키·컨테이너, 최상위 JSON으로 배타 분할했다. 12건 모두 분할 합이 원문 바이트와 같다. HTTP/SSE 전송 프레임·provider 메타데이터/echo schema·암호화 추론은 이 출력 바이트 분모에 섞지 않았다. 모델 생성 JSON과 전송 로그 총바이트는 다르다.

| 호출당 평균 | P5 | goal-third |
|---|---:|---:|
| output_text 전체B | 5,791.83 | 13,078.33 |
| spatial subtreeB | 1,688.17 | 8,521.33 |
| items와 나머지B | 4,103.67 | 4,557 |
| placements.unknowns B(위 spatial 안의 부분집합) | 859 | 4,545.17 |
| 실제 실물 행수 | 31.67 | 38.67 |

전체 출력 평균 증가7,286.5B 중 공간 부분 증가는6,833.17B(**93.78%**)였다. 이는 UTF-8바이트 산술이며 추론·토큰·지연의 원인 비율은 아니다. 블로커스61429는24실물의 출력19,576B 중 공간16,803B, 그 안의 unknowns9,358B다. 각 placement에서 긴 필드명을 반복하고, 판 밖/자유 영역/방향·반사 미확정을 field/reason으로 매번 반복한다. 실물/값을 이미 숫자 코드로 보내는 a/x와 다른 구조다. 게임 주소 계약에도 같은 orientation/activation 정책이 영역마다 반복되지만 이번 A/B 우선 후보에서는 바꾸지 않는다.

## 우선 후보: placement10개 키만 고정 별칭으로

원 의미·유형·값·null·순서·unknowns.field와 모든 사유 문자열을 그대로 두고 spatial.placements 각 객체의 다음10개 **키 이름만** 바꾼다. 다른 spatial/stateTemplate/items 형식은 바꾸지 않는다.

`observationRef:o`, `boardInstanceRef:b`, `areaId:a`, `namespace:n`, `anchorAddress:h`, `coveredAddresses:c`, `coverageComplete:v`, `boardRotationDegrees:r`, `reflected:f`, `unknowns:u`.

모델이 사전을 새로 만들거나 사유를 생략하지 않는다. 요청에 이 고정 대응을 명시하고, 서버에서 기존 원 키로 역확장한 뒤 현재 정식 검증·저장 경로를 사용한다. 사유 사전화와 areaDefaults 실험은 별도 탐색 자료로만 남겼으며 이번 우선 후보에는 합치지 않았다.

| 기존 응답 | placement수 | 출력 원B | 키 축약 후B | 절감B |
|---|---:|---:|---:|---:|
| P5 patchwork-a | 7 | 6,105 | 5,286 | 819 |
| P5 patchwork-b | 6 | 5,683 | 4,981 | 702 |
| P5 small-world2·stone-age2 | 0 | 각 원문 | 무변경 | 0 |
| tiny-towns4724105 | 14 | 12,941 | 11,303 | 1,638 |
| blokus858610 | 11 | 10,396 | 9,109 | 1,287 |
| king-of-tokyo898785 | 9 | 7,570 | 6,517 | 1,053 |
| tiny-towns6818867 | 14 | 12,952 | 11,314 | 1,638 |
| blokus61429 | 23 | 19,576 | 16,885 | 2,691 |
| king-of-tokyo1094536 | 0 | 15,035 | 15,035 | 0 |

**VERIFIED:** 기존12/12건 역확장 후 output_text 원바이트 SHA가 동일하다. 유효한84placement에서 정확히117B씩, 총9,828B 절감이다. goal-third6건 합78,470→70,163B(**−10.59%**), 5건 개선·1건 무변경이다. 전체12건은7건 개선·5건 무변경·악화0건이다. 가역성은 기존 답을 손상 없이 운반할 수 있다는 증거이며, 새 모델이 같은 답을 낸다는 증거는 아니다.

명시 대응 설명429 UTF-8바이트와 schema234B 감소를 실제 요청 문자열에 적용하면 공간 요청8건은 **각236 wire바이트 증가**, 비공간4건은 그대로다. 토큰 절감·추론 변화·시간 효과는 아직 미측정이다. 입력·출력 이득을 상쇄한 단일 성능 점수로 바꾸지 않는다.

## 구현의 최소 변경 경로

제품 변경은 아직 없다. private 실험에서 먼저 다음을 확인할 수 있다.

1. `server/ai/terraCompact.ts`의 compactTerraContract에서 **새 실험 profile에만** spatial schema placements.items.properties/required를 동일10키 맵으로 바꾸고 명시 대응 한 줄을 덧붙인다. 기존 타입·enum·nullable·maxItems/required·additionalProperties와 나머지 schema는 보존한다. `server/ai/spatialWire.ts`의 공용 정식 schema를 전역 변경할 필요는 없다.
2. `server/ai/terraGameReader.ts`의 decodeTerraPayload에서 decodeLiteralObservationPayload로 넘기기 전에 새 profile의 spatial.placements 키를 원래 이름으로만 역확장한다. 기존 `shared/spatialObservation.ts` validateSpatialResult는 그대로 사용한다. 알 수 없는 키나 구/신 키 혼합은 명확한 형식 오류로 처리하며 의미/수량/사유를 보충하지 않는다. 원 `providerResponse`는 축약된 실제 응답 그대로 남기고 정식 관측은 기존 형식으로 유지한다.
3. 실제 제품 연결 시 새 adapter profile 식별은 shared/lightweightRecognition.ts의 adapterVersion 타입과 terraGameReader.validateProfile/terraCompact.usesLeanTerraWire 분기에 추가해야 한다. 현재 기본 LEAN_TERRA_PROFILE=v7과 과거 profile 재생·등록 stateTemplate은 바꾸지 않는다. 게임별 분기는 필요 없다.
4. targeted 검증은12개 원문 exact SHA 역확장, 타입/enum/null/unknowns·진단 동등, 혼합/오류 거절, 공간 없는 v7 본문 무변경, 다중셀60도·partial·null/0·관계·사진ref 저장 보존이다. 실제 새 A/B의 정답·생성량·완료/첫값 시각은 별도 사전 봉인 후 감독이 판단한다.

## 한계와 재현

실제 usage는 전체 입력·캐시·전체 출력·추론만 공개했다. 요청 항목별 토큰, 이미지 절대 토큰, 내부 추론 텍스트·추론 시간은 복원할 수 없다. 이 바이트 분해와 별도로 맨 아래에 공개 토크나이저 두 종류로 계산한 텍스트 구간별 추정치를 실었다. raw UTF-8바이트/실제 usage/후보 바이트 counterfactual을 구분했다. 추론은 출력 토큰에 포함되므로 두 값을 다시 합산하지 않는다. cohort별 중앙값도 항목 합이 성립하지 않아 배타 분해에는 평균/합을 사용했다. P5 캐시0/6, goal-third 캐시3/6이며 게임·이미지·주소 계약·실물 수·모델 출력·호출 순서·캐시·시스템 부하가 다르다. 지연 증가를 특정 프롬프트 항목의 몇 초로 배분할 수 없다.

private 근거 루트는 `/Users/jeonggyuju/KeepBoard-private/goal-fifth/request-size`다. source-pins.json에 기존12요청+12unit+원장25파일 SHA, published-ledger-check.json에 공개 원장12행 검산, prompt-sections.json/calls.csv에 입력 배타 분해, output-partitions.json에 출력 배타 분해·usage, image-only-pairs.json에6쌍 동등성, placement-key-proof/에12개 축약/역확장 원문과 각3개 SHA가 있다. 원본은 수정하지 않았다.

```sh
python3 /Users/jeonggyuju/KeepBoard-private/goal-fifth/request-size/analyze.py
python3 /Users/jeonggyuju/KeepBoard-private/goal-fifth/request-size/placement-keys.py
python3 /Users/jeonggyuju/KeepBoard-private/goal-fifth/request-size/summarize.py
```

스크립트는 지정한 원장/12요청/12unit만 읽고 private 파생 자료만 쓴다. API·키·앱 설정·서버를 사용하지 않는다. 이후 private 실험 working/은 분석 manifest에서 분리해 원 분석 결과를 보존한다.

분석 manifest SHA-256: `53d285bd971dd99c250c534d8b2b3de722e5da17c3ae008f18a88dd1f00459eb` (57파일, working/ 제외).


## 별도 private adapter 무료 재생 완료

제품에 연결하지 않은 실험 adapter를 `/Users/jeonggyuju/KeepBoard-private/goal-fifth/request-size/working/placementAliasAdapter.ts`에 준비했다. 기준 소스는 `4e3e34b8c83ae98d981cf60b953060e26f5b7201`의 읽기 전용 archive이며 원본 제품 파일은 수정하지 않았다. 선택값은 `baseline` / `placement-alias-v1`이다. `buildExperimentalBody({selection,request,definition,image,mimeType})`가 본문을 만들고 `decodeExperimentalResponse({selection,native,request,definition,transforms})`가 기존 정식 결과와 원 native를 반환한다. 네트워크·설정·키·retry 동작은 없다.

집중 시험은7/7, 실패·skip0이며 strict 대상 타입 검사도 exit0이다. 원문/후보 schema 동등성12/12, 실제 공간 요청 본문 SHA 재생8/8, 실제 decoder의 전체 정규화 관측·physicalUnits·trace/deferred 진단 동등8/8을 확인했다. 구/신 alias 혼합·구 키 대입·누락/추가 키는 거절하며, 타입·enum·null 오류는 기존 검증기의 같은 진단을 유지한다. 원 providerResponse는 축약된 실제 응답 그대로 남긴다. 초기 snapshot 준비의 누락된 JSON/선언 의존성만 같은 커밋에서 추가한 뒤 검증했으며 소스 자체는 고치지 않았다.

새 호출의 범위는 ordinary common_public spatial 단독 high, readMode 없음/boxes다. stateTemplate/scene/values/cells·private는 제외한다. `compactNativeForReplay`는 기존 답의 무료 변환 재생 전용이며 새 모델 응답으로 인용하지 않는다. 실행·선택·검증 명령은 private `working/README.md`, 수정 범위는 `working/adapter.diff`, 원본별 검산은 `working/proof/`에 있다. 전체 제품 테스트·빌드나 새 유료 A/B는 이 작업에서 실행하지 않았다.

adapter SHA-256: `225bc3941b2fd30b2048e2df07d5dfed303bf382e9d60e2892646d05694517db`. private 실험 manifest SHA-256: `5aedeae696d214e3bf8f1ae212159d32aad4ba9903a15b91550cde8391a7e051` (373파일, 원 기준 source snapshot 포함). 기존 분석 manifest와 별도다.

## 텍스트를 토큰 단위로 재검산

원래 전송한 프롬프트와 스키마, 실제 반환된 JSON의 텍스트를 공개 토크나이저로 로컬에서 다시 셌다. 아래 숫자는 각 군 6건의 **호출당 평균 추정 토큰**이다. 공급자가 직접 반환한 합계는 이 문서 첫 표에 있다. 입력 그림을 나타내는 base64 문자열은 텍스트로 세지 않았다. [OpenAI tiktoken](https://github.com/openai/tiktoken)

| 구간 | P5 | 다음 일반 high | 차이 |
|---|---:|---:|---:|
| 구성물·속성·공개 영역 선언 | 612.3 | 553.7 | −58.7 |
| 공통 실물·값 지시 | 771.0 | 781.0 | +10.0 |
| 공간 지시와 주소 계약 | 662.0 | 1,684.7 | +1,022.7 |
| 등록 상태 틀 | 0 | 0 | 0 |
| 스키마를 직렬화한 텍스트 | 569.0 | 1,156.3 | +587.3 |
| 응답 중 공간 구조 | 405.0 | 2,056.7 | +1,651.7 |
| 응답 중 실물·값 배열 | 1,852.5 | 2,122.7 | +270.2 |

`o200k_base`로 응답 전체 텍스트를 센 값은 12건 모두 제공자의 비추론 출력보다 정확히 11토큰 적었다. 따라서 이 표본의 비추론 출력 증가분 약 1,924토큰 가운데 약 1,652토큰(85.9%)이 공간 JSON에 해당한다. 다른 공개 인코딩인 `cl100k_base`로도 가장 큰 증가 항목은 입력의 공간 지시·주소 계약(+1,144.3)과 출력의 공간 구조(+1,822.3)였다. Terra가 입력 스키마를 내부에서 직렬화하는 방식, 영상 토큰과 내부 추론의 항목별 비용은 공개 응답에서 확인할 수 없다.

재현 원자료는 private `supervisor/token-estimates/{measure.py,tokens.json}`에 있다. 12개 응답 원문의 UTF-8을 복원해 맞춘 뒤 토큰의 시작 바이트가 속한 구간으로 귀속했다. `tiktoken 0.14.0`, 비교 원장 SHA-256 `45b7c8336642667ee54d41dfeca3fcf4ef45af7bab14409ad434a36e35ab8458`이다.
