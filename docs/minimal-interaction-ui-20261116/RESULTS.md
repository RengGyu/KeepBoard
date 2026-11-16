# 최소 상호작용 UI 결과 — 2026-11-16

VERIFIED: 구현·무료 재생·실제 Chrome 검수를 완료했다. 원응답·원값·수동값·memberRefs·receipt는 보존하고 표시·질문 정책만 바꿨다. 이전 11파일은 `e61043d`로 먼저 커밋했다. 이번 변경도 모두 최종 커밋으로 마감한다.

| 사용자 질문 | 전 → 후 | 전후 캡처(390px) |
|---|---:|---|
| 젝스님트 | 4 → 0 | [전][sb] / [후][sa] |
| 마치코로 | 1 → 0 | [전][mb] / [후][ma] |
| 바퀴벌레 포커 | 0 → 0 | [전][cb] / [후][ca] |

두 화면 크기에서 동일했다. 질문 수 감소는 표시 정책의 결과이며 판독 정확도 개선 수치가 아니다. 마치코로의 **미배정 실물 17개는 질문 수가 아니다**. 이 실물은 보존했다. 실제 한 탭 답변 대상이 없는 기존 항목은 접힌 진단으로 남겼다.

| B | 전 → 후 | 화면 |
|---|---|---|
| 1 제목 | 종류가 이름처럼 보임 → printedName만 제목, 없으면 이름 미확인; 원 cardType은 보조 배지 | [마치코로][ma] |
| 2 단어 | 글자 단위 끊김 → Latin 단어 유지·한글 keep-all·최대 2줄/말줄임·11px 이상·전체 aria/정정 값 | [마치코로][ma] |
| 3 미확인 | `?`·빈 대체 그림 → 대상명+미확인/미확인 n, 빈 category 그림 제거; 선택 버튼도 대상명 표시 | [바퀴벌레 포커][ca] |
| 4 더미 | 겹친 카드의 긴 표시 → 이름·장수·색띠·펼침 칩, 48px 원 ID 버튼 유지 | [마치코로][ma] |
| 5 용어·번호 | 관측·전체 연번 → 구역 이름·구역별 줄/더미 1부터 | [마치코로][ma] |
| 6 가림 | 선택 위치 보호 부족 → 스크롤 여백, 실제 카드/정정 창의 포커스 가림 없음 | [가로 화면][mal] |
| 7 줄 | 확정 세로 줄의 긴 작업면 → 공유 표시 순서대로 가로; Six 4줄 높이 526.375px, 390px에서 5장 무넘침 | [젝스님트][sa] |
| 8 숫자 | 주값·벌점이 섞임 → 큰 주값 하나, 팩 라벨이 붙은 작은 보조 배지; 104와 벌점 1도 유지 | [젝스님트][sa] |
| 9 공용 | 공용 줄에도 소유자 선택 → 선언된 공용 줄에서 숨김; 개인 도시 3곳은 유지 | [마치코로][ma] |
| 10 질문 | issue·미독을 확인 요구로 노출 → userQuestions만 표시, 0이면 영역 없음; diagnostics는 접힘 | [젝스님트][sa] |

844×390, DSF2: [젝스님트][sal] / [마치코로][mal] / [바퀴벌레 포커][cal]. 전후 총 12캡처는 Git 밖 로컬 전용이며 [SHA·크기 목록](supervisor/captures.json)에 기록했다.

| 무료 회귀 | 전 → 후 |
|---|---|
| 아줄 / 사그라다 / 하나비 / 코드네임 | 25 / 15 / 5 / 25 → 동일 |
| 루미큐브 | 17묶음·58타일 → 동일, loose 0·조커 표현 미상 1 유지 |
| 마치코로 주 복원판 | 40버튼·고유 40 → 동일; 두 크기에서 40/40 중심 hit, 최소 높이 48px |
| 젝스님트 | 4줄 오름차순·원 20 ID·숫자 순서 위반 0 → 동일 |
| 바퀴벌레 포커 | 21버튼·고유 21 → 동일 |
| 원 ID 정정→기록→저장→새로고침 | 두 크기×3게임 6/6 유지; 매번 선택 실물 1개만 변경, 타 실물·receipt 동일 |

검증: 지정 `npx tsx --test` 관련 **86/86**, 별도 engine/room **22/22**, 타입 포함 최종 **npm run build 통과**. 실행 간 fixture 중복은 합산하지 않았다. 테스트 수는 정확도 수치가 아니다. 이름 요소의 computed CSS에 anywhere/break-all 없음, 진단 접힘·질문 0·실제 넘침일 때만 안내를 확인했다. 빌드에는 기존 큰 chunk 경고가 남는다.

근거: [Chrome DOM](supervisor/after-dom.json), [실제 정정·receipt 해시](supervisor/chrome-corrections.json), [40 타깃](supervisor/chrome-hit-tests.json), [무료 고정 재생](supervisor/fixed-after.json), [저장 화면 재생](supervisor/saved-displays.json), [최종 소스 SHA](supervisor/source-inventory.json), [검증 로그](supervisor/final-tests.log), [build](supervisor/build.log), [핵심 diff 안내](DIFF_GUIDE.md).

남은 문제는 두 가지다. 마치코로 첫 공급 줄은 축이 미확정이어서 기존 세로 표시가 남는다. 원응답에서 읽히지 않은 이름·값은 미확인으로 남아 있다. 이번에 이를 추정하거나 사진을 보고 고치지 않았다.

실폰 Safari·새 판독 정확도는 범위 밖이다. 유료 호출·키 접근·배포·18영역 재채점·채점기 수정은 모두 0회다. 원 저장 3개와 채점기 3개의 SHA가 같았다.

[sb]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/before/six-nimmt-390.jpg
[sa]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/six-nimmt-390.jpg
[sal]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/six-nimmt-844.jpg
[mb]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/before/machi-koro-390.jpg
[ma]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/machi-koro-390.jpg
[mal]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/machi-koro-844.jpg
[cb]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/before/cockroach-poker-390.jpg
[ca]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/cockroach-poker-390.jpg
[cal]: /Users/jeonggyuju/KeepBoard-private/minimal-interaction-ui-20261116/after/cockroach-poker-844.jpg
