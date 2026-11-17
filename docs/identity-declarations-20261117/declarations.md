# 표시 전용 구성물 선언 — Sol2

**VERIFIED:** 117게임 / 421공통 구성물 종류의 결정적 초안을 기존 `tools/readouts/generate.py`에 연결했다. 관련 검사 **12/12 PASS**, 실패·skip 0이다. 전체 테스트·빌드 및 UI 소비/실제 화면 검수는 감독 통합 범위이며 여기서 실행하지 않았다. 판독 정확도나 전체 의미 검토 완료를 뜻하지 않는다.

| 항목 | 선언 | 미선언 |
|---|---:|---:|
| identityPropertyIds | 17 | 404 |
| categoryPropertyIds | 259 | 162 |
| 하위유형 비적용 | 1 | 420 |

행 status는 explicit 2 / draft 264 / undeclared 155다. 식별 미선언 구성물이 **하나라도 있는 게임은 116**, 모든 구성물의 status가 undeclared인 게임은 **12**, undeclared 구성물이 하나라도 있는 게임은 **93**이다. 이 세 분모를 혼용하지 않는다. 전체 행·규칙 ID·미선언 이유와 identity/category/subtype 목록은 [generated-list.json](generated-list.json)에 있다. 근거의 파일 SHA·JSON pointer/TSV line은 [배포 데이터](../../shared/readouts/component-presentation.generated.json)에 있다.

```ts
// shared/readouts/componentPresentation.ts
componentPresentation(pack: GamePack, componentId: string | null): ComponentPresentation | undefined;
displayNonApplicablePropertyIds(
  decl: ComponentPresentation | undefined,
  effectiveValues: Readonly<Record<string, Pick<EffectiveRuleValue, 'status' | 'value'>>>
): string[];
```

`ComponentPresentation`은 우선순위 순서의 `identityPropertyIds`, `categoryPropertyIds`, 선택적 `propertyApplicability.nonApplicableWhen`, status/evidence/undeclaredReasons를 제공한다. 값·판정·gap·필드 유효성은 바꾸지 않는다. subtype은 `status:known`의 정확한 discriminator literal만 적용한다. unknown/null/invalid, 이름 추측, 대소문자 정규화는 비적용 근거가 아니다. 수동 null·기존 값도 변경하지 않는다.

현재 readout과 **packId / packVersion / gameId / editionId / sourceSHA / schema**가 모두 맞을 때만 조회한다. 구판·미일치 팩은 undefined이며 기존 readout validator와 기존 여섯 catalog는 변경하지 않았다. 별도 표시 데이터가 없거나 pin이 다르더라도 원래 유효한 selected-game payload/readout은 계속 열린다. 기존 `shared/readouts/presentation.ts`도 변경 0이다.

초안은 `profiles.tsv`에 실제 작성된 visible `*Name` / `*Identity` 및 명시 식별 필드만 identity로, `*Type`을 category로 사용한다. 일반 `base_fields`의 printedName이나 단순 text 타입은 식별 의미의 근거로 쓰지 않는다. 후보가 없으면 빈 목록+이유를 보존했다. 반복 가능한 선언 규칙은 [authoring](../../tools/readouts/component-presentation.source.json)에 있다. 새 병렬 프로필/판독 체계는 없다.

명시 사용자 규칙은 Cock/cards identity `[creature]`, Machi/cards identity `[printedName]`·category `[cardType]`, 알려진 `cardType`이 정확히 `landmark` 또는 `랜드마크`일 때만 activationNumber 비적용이다. 두 정확한 표기 외의 문자열은 추론하지 않는다. 이 2행의 사용자 출처와 공식 보강 자료 URL/페이지를 authoring provenance에 별도 기록했다. 공식 PDF bytes/text 확인은 **REPORTED: 감독 확인**, worker의 추가 fetch는 0이다. Cock 공식 룰북 p9의 8종 생물 카드, Machi 출판사 연결 룰북 p3의 Establishment/Landmark 별도 도표를 구분해 기록했다.

브라우저는 기존 selected-game 파일에 해당 exact 게임의 presentation만 받는다. `componentPresentationSource.ts`의 Node 전체 조회는 Vite에서 `src/gameData.ts`의 sparse cache로 alias된다. 공유 helper가 생성 전체 JSON을 초기 브라우저 모듈로 당기지 않는 actual Vite 검사를 통과했다. 원래 readout/photo/capture payload 필드는 그대로이며 presentation만 선택적으로 추가했다.

재현 명령:

```sh
python3 tools/readouts/generate.py --presentation-only
npx tsx --test tests/component-presentation.test.ts tests/component-presentation-client.test.ts tests/selected-game-loading.test.ts
```

`--presentation-only`는 새 display JSON과 generated-list만 쓴다. `--presentation-output` / `--report-dir`로 격리 출력할 수 있다. 두 격리 실행의 JSON/report bytes가 서로 및 체크인 대상과 동일했다. 정상 generate 경로도 같은 함수를 호출하도록 연결했지만, 원 계약 재생성을 피하기 위해 정상 전체 generate는 이번에 실행하지 않았다.

검사는 421종류/유효 visible literal 필드·근거 pointer/SHA·명시 규칙, 각 pin 불일치, known/unknown subtype, 재현성, 구형 selected payload, retired descriptor와 새 데이터 미일치, actual Vite sparse 조회를 확인한다. 재생성 전후 모든 기존 catalog/contracts/상위 photo 정의 JSON과 runtime 핀을 비교하며, 작업 시작에 별도 보존한 핵심 **20파일 SHA도 모두 동일**하다. 첫 관련 실행의 테스트 1실패는 Machi 구성물을 2종으로 가정한 fixture 오류였고 실제 계약 3종과 대조하도록 고친 뒤 같은 12검사를 모두 재실행했다. 제품 선언의 변경은 없었다.

**동결:** 아래 12파일의 현재 SHA를 인계한다. 감독/다른 작업자의 UI·audit·metrics 변경은 이 목록 밖이며 건드리지 않았다. 사진·저장 판독 응답·키 접근 / provider / 커밋 / 배포는 모두 0이다.

| 파일 | SHA256 |
|---|---|
| shared/readouts/componentPresentation.ts | e839a2a2eddb12d2326a7b9ee4698603f91f66e970d18ec7ffd28f275923ac17 |
| shared/readouts/componentPresentationSource.ts | e829a62fefe0e440f0dd275c996d13c4fbd186d41af1a80d685f3f84773abf8c |
| shared/readouts/componentPresentationTypes.ts | 9daf577c5837256f0628db5efaede23d373902d8df3001f1c70f7b49e1903c68 |
| shared/readouts/component-presentation.generated.json | eb78140762ebd4662d5c3bf8c5ea3f1d3c846e82a57f519ad77a4c77c0d97e56 |
| tools/readouts/component-presentation.source.json | e754899932e89b9974fb16f1bc532f2d0e89e7d7a0b8aaf6cacb365b185108e6 |
| tools/readouts/component_presentation.py | 7c5fa7933993025b8d923f5a0f7ff83c030f6d316b036d4538458a6fa5db7d69 |
| tools/readouts/generate.py | 73b7baeb35f6807f3f10b9de868452c3a730fbebe2aba061f0d1a927a6398b83 |
| tools/readouts/client-assets.ts | 683afc29cd94039fed52b468c1da962a25059d7f9f4831d0e3f5b60c9af983a7 |
| src/gameData.ts | ceb5cf7b08a23a20aba484ac8b521fb7330973330312866ad06fc35feb6afd0f |
| tests/component-presentation.test.ts | c6f960c8895989e343fc8762cbdba7eb1c5a6a2b4f2072c0a5b57b8bb9ea0662 |
| tests/component-presentation-client.test.ts | 529d4acec55165afc7a3fd9942d3068164e5008a46749398cd56ab85c61f655a |
| docs/identity-declarations-20261117/generated-list.json | 400b48851ad5912ca2c0b8b15eb50aae9fa15ea161b59a8dfe36107448477e3b |
