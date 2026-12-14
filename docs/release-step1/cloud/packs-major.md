# 큰 문제 게임팩 6종 + TI4 보완 (클라우드 세션, 2026-12-10~11)

**결과: 7개 중 4개 게임팩(TI4·가이아 프로젝트·테라 미스티카·스톤 에이지)을 규칙서로 확인해 고치고 재생성까지 마쳤다. 콩코르디아·보이드폴·하나비는 구조상 막혀 제안으로 남겼다.**

브랜치 `cloud/packs-major`에 푸시했다. PR과 병합은 하지 않았다. 내용 승인은 사용자 몫이다.

## 네 가지 결정을 이렇게 진행했다 (12월 11일 지시)

| 결정 | 한 일 |
|---|---|
| 1. 패치 적용 | 맥을 기다리지 않고 여기서 재생성까지 끝냄(아래 4번 덕분) |
| 2. 규칙서 | 호스트 4곳 허용 승인을 받아 공식 PDF 4개를 내려받아 대조 |
| 3. 하나비 손패 | 만들지 않음. 새 기능이라 제안만 유지 |
| 4. 생성기 어긋남 | 생성 도구 2곳을 고쳐 깨끗한 상태에서 결과가 그대로 재현되게 함 |

## 도구 수정 (4번)

| 파일 | 고친 것 |
|---|---|
| `readouts/generate.py` | 11월 3일 승인된 수정 2건(마치코로·글룸헤이븐)을 생성기에 넣음 |
| `revise-inputs.ts` | 계약 단계가 바뀐 생성 데이터만 다시 고정하게 함 |

- 전에는 계약 단계가 모든 입력을 다시 고정해, 나중에 승인된 고정값을 잃고 저장소에 없는 파일(`sol-preflight.json`)을 읽었다.
- 고친 뒤 손대지 않은 상태에서 계약·readout·복원 정책·복원 프로필이 바이트 단위로 같게 나온다.

## 게임별: 고친 것

### 트와일라잇 임페리움 4판

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 승점 표식 `score` | 추가. 놓인 칸 숫자. 영역 `agenda` | Learn to Play 구성물 목록, "Prepare Objectives", "Scoring Objectives" |
| 의장 토큰 `speaker` | 추가. 보유자(직접 입력). 영역 `faction` | 같은 문서 "1 Speaker Token", 전략 단계 |
| 관리인 토큰 `custodians` | 추가. 놓인 곳(직접 입력). 영역 `galaxy` | 같은 문서 "1 Custodians Token", 상태 단계 |

본문: `docs/game-essentials/sources/twilight-imperium-4-ltp.txt`.

### 가이아 프로젝트

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 플레이어 토큰 `markers` | 추가. 트랙 종류·칸. 영역 `research` | 규칙서 p.2 구성물, 준비(연구 6곳 0단계, 승점 트랙 10칸) |
| 라운드·최종 점수 타일 `scoring` | 추가. 놓인 라운드 칸. 영역 `research` | p.2 "10 Round Scoring Tiles", "6 Final Scoring Tiles", 점수판 준비 |
| 행동 토큰 `actions` | 추가. 덮은 행동 칸. 영역 `research`·`faction` | p.2 "20 Action Tokens", 파워·Q.I.C. 행동, 라운드 정리 |

본문: `cloud/sources/gaia-project-rules.txt` (Capstone 영문 규칙서).

### 테라 미스티카

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 플레이어 표식 `markers` | 추가. 트랙 종류·칸. 영역 `map`·`faction`·`cults` | 규칙서 p.3 "7 Markers", p.4 준비 |
| 보너스 카드 `bonus` | 추가(카드). 쌓인 동전 수. 영역 `faction`·`cults` | p.3 "9 Bonus cards", p.6 |
| 점수 타일·게임 종료 토큰 `scoring` | 추가. 놓인 라운드 칸. 영역 `map` | p.3 "8 Scoring tiles", "1 Game end token" |
| 행동 토큰 `actions` | 추가. 덮은 행동 칸. 영역 `map`·`faction` | p.3 "17 Action tokens", 파워·특수 행동 절 |
| 도시·호의 타일 `tiles` | 이름·설명에서 보너스 카드를 뺌 | p.3 |

본문: `docs/art-confirmation/sources/terra-mystica-rules.txt`.

### 스톤 에이지

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 점수·농업 표식 `markers` | 추가. 트랙 종류·칸. 영역 `actions` | 규칙서 구성물 "8 markers in two sizes", 준비 10번 |
| 도구 타일 `tools` | 추가. 값, 돌려 놓았는지. 영역 `actions`·`player` | "18 Tool tiles", 도구 절(쓰면 90도 돌림) |
| 건물 타일 `buildings` | 추가(타일). 더미에 남은 장수. 영역 `market`·`player` | "28 Building tiles", 준비 9번 |
| 문명 카드 `cards` | 이름·설명에서 건물을 뺌 | "36 Civilization cards" |
| 주사위 `dice` | `actions` 영역에 넣음 | "7 dice" |

본문: `cloud/sources/stone-age-rules.txt` (Hans im Glück 영문 규칙서).

## 게임별: 제안으로 남긴 것

| 게임 | 막힌 까닭 | 남긴 것 |
|---|---|---|
| 콩코르디아 | 이미 한 번 개정된 게임. 옛 버전 정의를 한 층만 보관하는 구조라 두 번째 개정은 지금 버전 저장분의 정의를 잃는다 | 명세 패치·속성 줄·영수증 |
| 보이드폴 | 콩코르디아와 같음 | 명세 패치·속성 줄·영수증 |
| 하나비 | 손패는 "본인만 못 보는 영역"이라 사진 정의 구분에 없다. 새 기능이 필요하다. 칸 정의 입력도 저장소에 없다 | 설명만 |

- 콩코르디아에 넣으려던 것: 도시 토큰 30개, 프라이펙투스 마그누스 카드, 지방 표식의 보이는 면(상품·동전). 규칙서 1.1판 p.1·p.3·p.4로 확인했다.
- 보이드폴에 넣으려던 것: 함대 토큰·전력 큐브, 길드·설치물 토큰, "오염"→"부패". 규칙서 p.3~4, p.18, p.21~22로 확인했다.
- 파일: `concordia-voidfall-specs.patch`, `concordia-voidfall-profiles.txt`, `concordia-voidfall-receipts.json`.
- 하나비 규칙서(ABACUS 독일어판)로 손패 재배열 허용, 힌트 토큰 8개(뒤집어 씀), 폭풍 토큰 3개를 확인했다. 지금 팩의 공용 영역은 규칙과 맞다.

## 받아들이지 않은 점검 지적

| 게임 | 지적 | 판단 |
|---|---|---|
| 콩코르디아 | 총독 "표식"이 없다 | 틀림. 표식은 없고 프라이펙투스 마그누스 "카드"가 있다 |
| 보이드폴 | 인구 주사위가 의심스럽다 | 틀림. 규칙서에 "Population dice" |
| 보이드폴 | 함대 유닛(모형)이 없다 | 일부만 맞음. 리테일판은 함대 토큰과 전력 큐브 |
| 하나비 | 손패 영역이 없다 | 일부만 맞음. 명세에는 있고 사진 정의에만 없다 |
| 하나비 | 뽑기 더미 장수가 없다 | 넣지 않음. 덱은 숨김 영역(실물 보존)으로 이미 있다 |
| TI4 | 세력판이 구성물로 없다, 카드 소유자 | 넣지 않음. 영역과 직접 입력 항목으로 이미 있다 |
| 가이아 | 건물에 위치 속성이 없다 | 넣지 않음. 기존 구성물 속성은 고정 회귀 시험에 묶여 있다 |
| 스톤 에이지 | 자원의 도구 값 속성 자리가 틀림 | 그대로 둠. 같은 까닭. 새 도구 타일에 값이 따로 있다 |
| 스플렌더 | 큰 문제 | 요약 스크립트 오류(지시대로 제외) |

## 판독 요청이 달라지는 것

- TI4: `galaxy`에서 관리인 토큰, `faction`에서 의장 토큰, `agenda`에서 승점 표식을 더 묻는다.
- 가이아: `research`에서 플레이어 토큰·점수 타일·행동 토큰, `faction`에서 행동 토큰.
- 테라 미스티카: `map`에서 표식·점수 타일·행동 토큰, `faction`에서 표식·보너스 카드·행동 토큰, `cults`에서 표식·보너스 카드.
- 스톤 에이지: `actions`에서 표식·도구·주사위, `player`에서 도구·건물, `market`에서 건물.
- `server/ai/*`와 화면 코드는 고치지 않았다.

## 사진 정의 SHA

| 게임 | 전 | 후 |
|---|---|---|
| TI4 | `9a949f53deb3` | `5c961e976020` |
| 가이아 | `df875ed39c62` | `654adc9e910a` |
| 테라 미스티카 | `56c8d71dcc0e` | `3b859def07e7` |
| 스톤 에이지 | `b98cb5f710e8` | `943db2615a86` |

- 다른 116개 게임의 사진 정의는 그대로다(생성 결과 비교).
- 예전 팩 버전 4개는 `retired-packs.json`과 `readouts/retired.json`에 남아, 그 버전으로 저장한 판이 열린다.
- 계약 고정값(`APPROVED_CONTRACT.sha256`)은 계약 diff가 네 게임 행과 입력 4줄뿐임을 확인한 뒤 바꿨다.

## 시험 파일을 고친 곳

| 파일 | 고친 것 |
|---|---|
| `component-presentation.test.ts` | 구성물 수 421→434, 이름 미선언 357→370, 목록 해시 |
| `p7-undeclared-cohorts.ts` | 사진 색인 SHA, 나중에 더한 구성물 13개 목록 |
| `undeclared-identity-regression.test.ts` | 그 13개를 고정 집단에서 제외 |
| `claude-list-wire.test.ts` | TI4 고정 문구를 예전 팩 버전으로 확인 |

고정 집단의 해시 3개는 바꾸지 않았다. 처음에는 기존 구성물 두 개의 속성 문구를 고쳐 이 해시가 깨졌고, 그 두 줄을 되돌렸다.

## 검증

- 기준선(고치기 전): `npm test` 2,160개 중 통과 2,091·실패 68·건너뜀 1, `npm run build` 통과.
- 마감(고친 뒤): 통과 2,091·실패 68·건너뜀 1. 실패 목록이 기준선과 같다(새 실패 0, `baseline-failing-tests.txt`). 빌드 통과.
- 재현: 마감 상태에서 `revise-all.sh`와 뒤따르는 생성기 3개를 다시 돌려도 바뀌는 파일이 없다.
- 예전 TI4 팩 버전으로 만든 판독 요청문이 고정 해시와 같다(`claude-list-wire.test.ts`).
- 2차 점검에서 본 것: 바뀐 사진 정의가 네 게임뿐인지, 계약 diff, 옛 팩 버전 조회, 재실행 시 변화 없음. 남은 것 하나: TI4 사진 맵 정책(`photo-map.json`)의 칸 배정 대상에 관리인 토큰은 넣지 않았다(화면 동작이라 손대지 않음. 사진 위 실제 위치로 보인다).

### 미검증

- 저장소에 없는 `docs/` 입력이 필요한 시험 68개(기준선에서도 실패). 맥에서만 돈다.
- 새 구성물의 실제 판독 품질과 화면 표시(판독 0회, 화면 확인 안 함).
- 우리말 이름이 한국어판 공식 용어와 같은지.
- 콩코르디아 도시 토큰의 준비 방법 문구(추출 본문에 없음).

## 맥에서 할 일 (순서대로)

```sh
git fetch origin cloud/packs-major
git checkout cloud/packs-major
npm ci
sh tools/game-runtime/revise-all.sh
T=tools/lightweight-recognition
npx tsx $T/generate-restoration.mts
npx tsx $T/generate-release-reading.mts
npx tsx $T/generate-spatial-definitions.mts
npx tsx tools/game-runtime/generate-restoration-profiles.ts
git status --short
npm test && npm run build
```

1. `git status --short`가 비어야 한다. 비지 않으면 맥의 입력이 이 클론과 다른 것이니 diff를 보고 멈춘다.
2. `npm test`는 실패 0이어야 한다. 여기서 못 돌린 68개가 이때 처음 돈다.
3. 앱을 띄워 TI4 저장 판 하나를 다시 열어 본다(예전 팩 버전이 그대로 열리는지).
4. 새 TI4 보드를 만들어 목록에 "승점 표식·의장 토큰·관리인 토큰"이 보이는지 본다. 실제 판독은 승인한 횟수 안에서만 한다.

## 정할 것

1. 이 브랜치의 네 게임 변경을 병합할지.
2. 콩코르디아·보이드폴: 옛 버전 정의를 여러 층 보관하도록 구조를 넓힐지(코드 변경).
3. 하나비 손패 사진 판독 기능을 만들지.
4. Default 환경에 더한 규칙서 호스트 4곳을 그대로 둘지.
