# 질문 정책 → 화면 계약 (감독 고정)

원 receipt/issue/구조/회원/값을 쓰지 않고 기존 projection 위에 표시 정책을 추가한다. 새 판독·새 저장 체계는 없다. 결정 근거는 기존 receipt ref·axisEvidence·orderRule·profile pin을 가리키는 파생 diagnostics로 기록하며 과거 receipt는 수정하지 않는다.

실제 공유 export를 Sol2가 구현한다. 최소 소비 계약은 다음과 같다.

실제 타입/export 도착: `shared/readingInteraction.ts`의 `ReadingInteractionItem`, `ReadingInteractionView`, `ReadingQuestionConditions`, `readingQuestionAllowed(conditions)`, `classifyReadingInteractions(items)`.
`ReadingInteractionItem`은 최소 필드 외에 `scopeKey`, 원 qualified `source/structureRefs`, `bindings`, `conditions:{changesStateOrDisplay,systemCannotDecide,oneTapAnswerable}`, `blockedBy`, `answerTarget`을 가진다. `answerTarget.kind:'editor'`는 한 탭 답변이 아니다. `one-tap-answer`라는 실제 답변 대상이 없는 기존 관측 issue는 진단으로 남긴다. 현재 projection의 일반 편집 진입점만으로 이 타입을 만들어 질문으로 승격하지 않는다.

- `projectStateTemplate` 전체 및 각 slot/observed structure view에 `userQuestions` / `diagnostics` 배열을 제공한다. 런타임에서 항상 배열, 구형 합성 fixture의 TS 호환에는 optional 허용한다. UI는 `??[]`를 쓴다.
- `userQuestions` 원소 최소: `{id:string,reason:string,label:string,slotIds:string[],observationRefs:string[]}`. 구조·source target은 원 qualified ref를 보존한 추가 필드로 전달한다. 질문의 실제 답/수정 대상이 명확해야 한다. 단순 편집창 열기를 '한 번의 탭으로 답변'이라고 간주하지 않는다.
- `diagnostics`는 같은 원인과 기존 근거·유보 사유를 보존한 파생 view다. 이름표 불일치(축 resolved), 규칙 방향 resolved, 위치/모델 순서 일치, 단순 unread/unsupported/format-invalid 등은 사용자 질문이 아니다.
- A의 필터는 `(답이 상태/표시에 영향) && (!시스템이 근거로 결정 가능) && (사진/판을 보고 한 번 탭으로 답 가능)`다. 각 조건의 통과/차단과 결합·중복 원인 묶음 테스트를 추가한다. 알 수 없는 reason은 기본 진단이며 무조건 질문 허용하지 않는다.
- 확정 axis/name mismatch·resolved rule 방향은 진단, 애매축·both/neither는 위3조건과 실제 수정 대상까지 통과하는 경우만 질문. 근거 부족은 조용히 미확인. 원인 묶음은 같은 scope/source/답변 대상의 동일 원인만 합치며 owner/사진을 임의 혼합하지 않는다.
- `stateTemplateActions` 등 사용자 질문 생성·집계는 같은 userQuestions를 소비한다. issues를 직접 다시 합산하지 않는다. 단순 미독은 미확인 표시로 남긴다. 기존 명시적 정정/저장 흐름은 유지한다.

Sol1은 shared/server를 편집하지 않는다. 화면에서는 위 userQuestions만 회색 문구/확인 개수로 표시하며 diagnostics/원 issue는 접힌 상세에만 보인다. 질문0이면 확인 영역이 없다. 렌더러는 공유 displayMembers/parts 순서만 사용한다. public 여부·속성 제목/보조 라벨은 현재 pack/정확 profile의 선언만 사용한다.

같은 실물의 하위 더미 칩은 한 버튼당 한 원 qualified ID를 유지하여 Machi 주 작업면40버튼/고유40을 보존한다. 칩 압축은 그림/표시만 바꾸며 원 회원 수나 저장 구조를 바꾸지 않는다. 상세 펼침과 원ID 수정은 기존 편집 경로를 재사용한다.

권한: Sol2 shared/질문 생성·집계 + 관련 tests. Sol1 src/CSS + 관련 UI tests. root 통합/격리서버/원본보호/Chrome/최종build/문서/커밋. 서로 소유 파일을 되돌리거나 편집하지 않는다. 실제 필요한 추가 typed field는 계약에 먼저 적고 알린다.

## 실제 소비 접근자

- `shared/observationGaps.ts::observationGapInteractions(assertion: Pick<Assertion,'id'|'ownerId'|'observationReceipts'> | undefined, definition?: PhotoDefinition): ReadingInteractionView`. 원 `observationGaps` Map을 바꾸지 않는다. 현재 미독·수량 모름은 상세 진단이며 실제 한 탭 답변 대상이 없어 `userQuestions`는 비어 있다. 미배정 실물 개수와 질문 개수는 별개다.
- `shared/rummikub.ts::rummikubRuleInteractions(gaps: readonly RummikubRuleGap[], assertion?: Pick<Assertion,'id'|'ownerId'>): ReadingInteractionView`. 원 native rules/gaps를 그대로 받아 파생 표시만 분류한다. 조커 표현 미상·묶음 유보는 편집 가능한 진단이고 자동 질문이 아니다.
- `shared/sessionReadingInteraction.ts::sessionReadingInteractions(session: Session, pack: GamePack, automaticReviews?: readonly PlannedAction[]): ReadingInteractionView`와 `readingInteractionActions(view: ReadingInteractionView, session: Session): PlannedAction[]`. `SessionView.userQuestions/diagnostics`에도 같은 파생 집계를 제공한다. 기존 `questions/ready/progress`는 명시 입력·저장 호환용으로 유지한다. 자동 사진 확인/재촬영 action은 이 `userQuestions`에서만 만든다. 보관·저장 및 기존 명시 입력/정정 경로는 유지한다.
- `projectStateTemplate` 전체 및 각 slot/observed structure에서 두 배열은 런타임에 항상 존재한다. 타입은 구형 합성 UI view 호환을 위해 optional이다. 표시 코드는 `?? []`로 소비한다.
- 확정 축 이름표 불일치의 원 issue는 그대로 남고, 그 issue의 파생 `conditions.systemCannotDecide`는 `false`다. rule-direction 확정/모델·입력 일치는 진단이고, 모델·입력 일치 진단은 실제 geometry 충돌이 없을 때만 제공한다.
- SessionView의 새 파생 메타도 기존 PIN/room redaction에서 해당 scope·보이는 실물 binding·사진 범위로 제한한다. 원 소유/권한을 새로 추론하지 않는다.

`ObservedStateStructureView.declaredPartition?: ObservationPartition`는 이미 검증한 stored exact label slot, semantic region의 partition 순으로 제공한다. 둘 다 없으면 같은 exact pack/version/source/edition/asset·profile/template pin과 한 sourceAreaId/허용 component에 일치하는 current 영역 선언만 fallback으로 제공한다. 증거가 없으면 undefined이며 `structure.ref.partition`(사진 요청 범위)을 대신 쓰지 않는다. 이는 사람 owner 식별이나 새 영역 판정이 아니다.
