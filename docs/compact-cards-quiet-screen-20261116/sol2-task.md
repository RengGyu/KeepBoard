TASK: 사진 단위 비차단 미독 안내(사용자 예외5번).
OUTCOME: 사진당 실패명시 또는 앞면·유효bbox 물체의 적용가능 visible 속성 미독 과반일 때만 한 줄 안내. 닫기·선택 재촬영, 저장은 막지 않음.
CAPABILITY / MODEL / EFFORT: C2 / gpt-6.1-sol / high / Normal, 실제 설정 확인 후 전달.
AUTHORITY: A1. 소유는 src/photoReadingNotice.ts, src/PhotoReadingNotice.tsx, tests/photo-reading-notice.test.ts 정확3파일 및 이번 sol2 요약문서. 너만 작업하는 것이 아니며 타인 변경을 되돌리지 않는다.
CONTEXT: /Users/jeonggyuju/.codex/policies/WORKER_RUNTIME_RULES.md, PROJECT_CONTEXT.md, docs/minimal-interaction-ui-20261116/RESULTS.md, 이번 contract.md. 기존 observationPropertyApplicable·receipt/source 검증·componentDefinition 읽기전용 재사용.
ALLOWED SCOPE: contract의 photoReadingNotices/PhotoReadingNotices 실제 export를 먼저 제공하고 Sol1용 signature 전달. accepted live original에 연결되는 photo/evidence/owner/epoch와 요청 allowlist·적용가능 visible 필드만 집계. 원 input facefront·bbox 유효 조건. 수동 live값 우선, 같은 source/piece/property 중복0. total>0 && unread*2>total 고정, exactlyhalf/zero/no-front/invalidbox는 안내0(실패명시예외). failedEvidenceIds로 판독실패를 명시받고 호출추측하지 않음. fail/majority 겹치면 사진안내1. 컴포넌트는 '이 사진은 대부분 읽지 못했어요 · 다시 찍기' 한줄+닫기, retake 선택callback만. 저장 blocker·자동실행0.
FORBIDDEN: shared/server/기존다른src·질문/순서/축정책·프로필/게임별분기·원값/ID/receipt/memberRefs 수정, 사진열람, provider/키/유료/배포/채점, commit/stage. SessionWorkspace 연결은 Sol1 소유.
ACCEPTANCE: 지정 npx tsx --test tests/photo-reading-notice.test.ts. threshold아래/동률/과반·실패/분모0·front/bbox·scope/중복/수동·닫기/retake/저장비차단·raw불변 단위검사. 실제export 즉시 알리고 완료SHA+명령+한계로 동결/반환.
ESCALATE IF: 저장자료의 실패표현/정확소스 경계가 불명확하면 근거 없는 fallback 대신 undefined/안내없음 처리하고 원인을 알린다. 로그·소스사본·큰JSON은 KeepBoard-private/compact-cards-quiet-screen-20261116/sol2/에, repo에는 짧은요약/SHA·경로만. 추가승인요청·범위확대 없이 routine 구현을 마감.
