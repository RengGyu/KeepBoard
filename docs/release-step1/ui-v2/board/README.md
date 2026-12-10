# 간단 화면 2차 개편 — 보드 (2026-12-10, 브랜치 `cloud/simple-board-v2`)

사진·판독 결과는 모두 합성이다(`tools/simple-board-preview/make-fixtures.mts`가 그린 SVG와 가짜 판독 영수증). 유료 판독 0회.
Playwright iPhone 13(390×844, DPR 3), 서버 없이 `tools/simple-board-preview/`의 미리보기 페이지로 찍었다.
글꼴 CDN(cdn.jsdelivr.net)이 이 환경에서 막혀 Pretendard 대신 기본 글꼴로 렌더됐다.

| 파일 | 내용 |
|---|---|
| old-*.png | 변경 전(`release1/photo-first` 9a3e101) |
| new-*.png | 변경 후 |
| *-before.png / *-after.png | 저장 전 / 저장·판독 후 |
| new-catan-after-zoom.png | ＋ 두 번(200%), 부품 칸 선택, 기사 칸 ＋1 |
| compare-*-after.png | 전(왼쪽)·후(오른쪽) 나란히 |
| metrics-summary.json | `tools/compact-ui-metrics.mjs` 1.13 요약(8화면) |

측정(같은 합성 입력, 같은 화면): 단어 중간 끊김 0→0, 종류명 제목 카드 0→0, 질문형 상태 문구 0→0, 칩 반복 0→0,
일반 글자 잘림 0→0, 가로 페이지 스크롤 0→0. 안쪽 가로 스크롤 요소: 전 카탄 2화면에 1개(차례 줄) → 후 0.
첫 화면 내용 비율·핵심 정보 노출률은 이 측정기가 `data-drawing-piece` 실물만 세서 새 화면(그림 조각은 장식 요소)에서는 0으로 나온다 — 측정 한계.
