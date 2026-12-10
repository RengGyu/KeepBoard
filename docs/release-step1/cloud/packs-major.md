# 큰 문제 게임팩 6종 + TI4 보완 (클라우드 세션, 2026-12-10)

**결과: 게임팩은 한 개도 고치지 못했다. 재생성 경로가 이 환경에서 끝까지 돌지 않아, 규칙서로 확인한 3개 게임(TI4·테라 미스티카·보이드폴)은 바로 적용할 수 있는 패치로, 나머지 4개는 제안으로 남겼다.**

브랜치 `cloud/packs-major`에는 이 보고서와 패치 파일만 있다. 생성 파일·테스트·코드는 기준선과 같다.

## 왜 멈췄나

게임팩 원본은 `docs/research/game-specs-120/games/<게임>.json`(구성물·영역)과 `tools/readouts/profiles.tsv`(속성)이고, `tools/game-runtime/revise-all.sh`가 나머지를 만든다. 세 게임을 고쳐 돌렸더니 두 곳에서 막혔다.

1. **빠진 입력 파일.** 계약 단계(`revise-inputs.ts contract`)가 `docs/lightweight-recognition/sol-preflight.json`을 읽는데 저장소에 없다(추적 안 됨). 사진 정의 계약을 다시 만들 수 없다.
2. **다른 게임이 바뀐다.** `tools/readouts/generate.py`를 돌리면 마치코로의 승인된 수정(`literalNumberText`)이 사라지고(`02-cards-tableau.json` 3줄), `05-campaign-combat.json`도 5줄 바뀐다(내용은 확인하지 않고 되돌렸다). 생성기가 커밋된 결과보다 뒤처져 있다. 7개 게임만 건드리라는 조건에 어긋난다.

그 밖에 하나비는 칸 정의 입력(`docs/slot-reading-data-20261109/`)도 저장소에 없다. 지시대로 억지로 맞추지 않고 모두 되돌렸다.

규칙서 사이트도 이 세션 네트워크 설정에서 막혀 있다(프록시 403). 그래서 저장소에 보관된 공식 규칙 본문이 있는 3개 게임만 원문으로 대조했다. 검색 요약은 근거로 쓰지 않았다(10월 26일 클라우드 세션과 같은 기준).

## 적용 방법 (맥에서)

```sh
git apply docs/release-step1/cloud/packs-major-sources.patch
npx tsx tools/game-runtime/revision-ledger.ts --write
sh tools/game-runtime/revise-all.sh
```

- 패치는 원본만 고친다: 명세 3개, `profiles.tsv`, `revision-evidence.json`(영수증), `component_presentation.py`(구성물 수 421 → 430).
- 그 뒤 할 일: 계약 diff 확인 후 `generate-photo-definitions.mts`의 `APPROVED_CONTRACT.sha256` 갱신, `tests/component-presentation.test.ts`의 421 → 430, 복원 정책·복원 프로필 재생성.
- 위 2번 문제(다른 게임의 readout이 바뀜)는 맥에서도 날 수 있다. `shared/readouts/catalogs/02·05`의 diff를 먼저 확인해야 한다.

## 게임별: 확인하고 패치에 담은 것

### 트와일라잇 임페리움 4판

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 승점 표식 `score` | 새로 추가. 놓인 칸 숫자(사진), 소유자(직접). 영역 `agenda` | Learn to Play 구성물 목록 "1 Victory Point Track", 준비 "Prepare Objectives", "Scoring Objectives" |
| 의장 토큰 `speaker` | 새로 추가. 보유자(직접). 영역 `faction` | 같은 문서 "1 Speaker Token", "Determine Speaker", 전략 단계 |
| 관리인 토큰 `custodians` | 새로 추가. 놓인 곳(직접). 영역 `galaxy` | 같은 문서 "1 Custodians Token", 상태 단계 |

근거 본문: `docs/game-essentials/sources/twilight-imperium-4-ltp.txt`.

### 테라 미스티카

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 플레이어 표식 `markers` | 새로 추가. 트랙 종류·칸 숫자(사진). 영역 `map`·`faction`·`cults` | 규칙서 p.3 "7 Markers", p.4 준비(교환·항해·승점 20·종교 4) |
| 보너스 카드 `bonus` | 새로 추가(카드). 쌓인 동전 수. 영역 `faction`·`cults` | p.3 "9 Bonus cards", p.6 |
| 점수 타일·게임 종료 토큰 `scoring` | 새로 추가. 놓인 라운드 칸. 영역 `map` | p.3 "8 Scoring tiles", "1 Game end token", p.5~6 |
| 행동 토큰 `actions` | 새로 추가. 덮은 행동 칸. 영역 `map`·`faction` | p.3 "17 Action tokens", 파워·특수 행동 절 |
| 도시·호의 타일 `tiles` | 이름·설명에서 보너스 카드를 뺌 | p.3 |

근거 본문: `docs/art-confirmation/sources/terra-mystica-rules.txt`.

### 보이드폴

| 구성물 | 바꾼 것 | 근거 |
|---|---|---|
| 함대 토큰·함대 전력 큐브 `fleets` | 새로 추가. 종류·큐브 수(사진), 소유자(직접). 영역 `galaxy`·`house` | 규칙서 p.3~4 Components, p.21~22 Fleets |
| 길드·설치물 토큰 `installations` | 새로 추가. 종류·보이는 면. 영역 `galaxy` | p.3~4, p.18 Guilds and Installations |
| 교역·부패·진행 `tokens` | "오염"을 "부패"로 고침 | p.3~4 "Corruption markers" |

근거 본문: `docs/art-confirmation/sources/voidfall-primary.txt`.

## 게임별: 제안만 남긴 것 (규칙서 미확인)

아래 수치는 검색 요약에서 본 것이고 원문을 열지 못했다.

| 게임 | 넣으려는 것 | 필요한 규칙서 |
|---|---|---|
| 가이아 프로젝트 | 연구 트랙 표식(트랙 6개), 승점 표식, 라운드·최종 득점 타일, 행동 토큰 | capstone-games.com 규칙서 PDF |
| 콩코르디아 | 도시 토큰(30개로 보임), 지방 보너스 표식(24개로 보임)을 주택과 분리 | riograndegames.com 규칙서 PDF |
| 스톤 에이지 | 점수 표식, 식량 트랙 표식, 도구 타일, 건물 타일을 카드에서 분리, 주사위를 `actions` 영역에 | hans-im-glueck.de 규칙서 PDF |
| 하나비 | 아래 참고 | abacusspiele.de 규칙서 PDF |

하나비는 사정이 다르다. 명세에는 손패 영역이 이미 있다(`hand`, 본인에게만 안 보임). 사진 정의에 없는 것은 "공용/공개 개인/본인 전용" 세 구분만 사진으로 받게 만든 설계 때문이다. 손패를 사진으로 읽으려면 "본인만 못 보는 영역" 구분을 새로 만들어야 하고, 이것은 게임팩 수정이 아니라 기능 추가다.

콩코르디아와 하나비는 손으로 쓴 복원 프로필 원본(`gamepacks/restoration-profiles/source/`)이 명세 SHA를 고정하고 있어, 명세를 고치면 그 파일도 함께 갱신해야 한다.

## 받아들이지 않은 점검 지적

| 게임 | 지적 | 판단 |
|---|---|---|
| 콩코르디아 | 총독 표식이 없다 | 원문 미확인이지만 근거 없음. 검색 요약에는 총독 "표식"이 없고 카드와 보너스 표식뿐이다. 보류 |
| 보이드폴 | 인구 주사위가 맞는지 의심 | 틀림. 규칙서에 "Population dice"가 있다 |
| 보이드폴 | 함대 유닛(코르벳·구축함 등 모형) | 일부만 맞음. 리테일판은 모형이 아니라 함대 토큰과 전력 큐브다 |
| 하나비 | 손패 영역이 없다 | 일부만 맞음. 명세에는 있고 사진 정의에만 없다 |
| TI4 | 세력판이 구성물로 없다, 카드 소유자 없음 | 이번 범위에 넣지 않음(영역과 직접 입력 항목으로 이미 있음) |
| 스플렌더 | 큰 문제 | 요약 스크립트 오류(지시대로 제외) |

## 판독 요청이 달라지는 것 (패치 적용 시)

- TI4: `agenda` 사진에서 승점 표식, `faction`에서 의장 토큰, `galaxy`에서 관리인 토큰을 더 묻는다.
- 테라 미스티카: `map`에서 표식·점수 타일·행동 토큰, `faction`에서 표식·보너스 카드·행동 토큰, `cults`에서 표식·보너스 카드를 더 묻는다.
- 보이드폴: `galaxy`에서 함대·길드/설치물, `house`에서 함대를 더 묻는다.
- `server/ai/*`는 고치지 않았다.

## 사진 정의 SHA

이 브랜치에서는 **바뀌지 않았다**(생성 파일을 되돌림). 패치를 적용해 재생성하면 세 게임의 팩 버전과 사진 정의 SHA가 바뀌고, 예전 버전은 `retired-packs.json`에 남는다.

## 검증

- 기준선(고치기 전): `npm ci`, `npm test` 2,160개 중 통과 2,091·실패 68·건너뜀 1, `npm run build` 통과. 실패는 저장소에 없는 `docs/` 입력 탓이다.
- 패치 적용 후 `game-specs/cli.ts validate --complete` 통과(120개 구조 유효), 장부 갱신과 런타임 팩·readout·캡처 프로필 재생성까지는 돌았다(구성물 430개). 그 뒤 계약 단계에서 멈췄다.
- 되돌린 뒤 `git apply --check`로 패치가 깨끗이 붙는 것을 확인했다.
- 되돌린 뒤 전체 `npm test`·`npm run build` 결과는 아래 "마감" 줄에 적는다.

마감: 되돌린 뒤 `npm test` 2,160개 중 통과 2,091·실패 68·건너뜀 1(실패 목록이 기준선과 같음, 새 실패 0), `npm run build` 통과. 실패 목록은 `baseline-failing-tests.txt`.

### 미검증

- 패치 적용 뒤의 사진 정의·복원 정책·복원 프로필 생성과 전체 테스트.
- 가이아 프로젝트·콩코르디아·스톤 에이지·하나비의 규칙서 원문.
- 우리말 이름이 한국어판 공식 용어와 같은지(일반 용어로 적었다).
- 새 구성물의 실제 판독 품질(판독 0회).

## 정할 것

1. 세 게임 패치를 맥에서 적용할지. 적용하면 TI4의 팩 버전이 바뀐다.
2. 나머지 네 게임: 이 환경에 규칙서 호스트 4곳을 허용할지, 맥에서 규칙서를 받아 저장소에 넣을지.
3. 하나비 손패를 사진으로 읽는 기능을 만들지.
4. 생성기와 커밋된 결과가 어긋난 것(readout 묶음 02·05)을 먼저 맞출지.
