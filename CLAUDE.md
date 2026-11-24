@AGENTS.md

## Claude Code 메모

- 사용자와는 한국어로, 결과는 쉽고 간결하게 보고한다.
- 단일 테스트: `npx tsx --test tests/<file>.test.ts` (node:test, vitest 아님). 마감 검증은 전체 `npm test`와 `npm run build`.
- `docs/`는 `.gitignore` 대상이라 커밋할 때 `git add -f`가 필요하다.
- 비공개 근거·원사진·유료 응답은 `~/KeepBoard-private/`에 둔다. 키 파일(`~/KeepBoard-secrets/`)은 열지 않는다.
- 최신 회차 진입점은 `PROJECT_CONTEXT.md` 맨 위 절이다.
