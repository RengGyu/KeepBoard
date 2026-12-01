# 가져온 UI 스킬 출처

2026-12-01에 원본 저장소에서 복사했다. 내용은 고치지 않았다(impeccable만 일부 파일 제외).

| 스킬 | 원본 | 커밋 | 라이선스 |
|---|---|---|---|
| impeccable | github.com/pbakaus/impeccable `.claude/skills/impeccable` | d0a9235 | Apache-2.0 (`impeccable/LICENSE`, `NOTICE.md`) |
| web-design-guidelines | github.com/vercel-labs/agent-skills `skills/web-design-guidelines` | 5a37a63 | MIT (저장소 README) |
| mobile-native, gestures, emil-design-eng, review-animations | github.com/emilkowalski/skills `skills/*` | cdc447a | MIT (각 폴더 `LICENSE`) |

impeccable 변경 사항: `scripts/` 폴더는 넣지 않았다. 그 안의 실행기는 처음 실행할 때 바이너리를 내려받고, 글꼴 목록과 브라우저 번들 용량이 1.7MB가 넘는다. 따라서 SKILL.md의 "Launcher unavailable" 절차에 따라 `reference/` 문서만 읽어서 쓴다.
