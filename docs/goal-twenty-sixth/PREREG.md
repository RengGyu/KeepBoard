# 26회차 규칙: Flash에 맞춘 판독 (판독 전에 쓰고 커밋, 2026-12-13)

설계와 까닭: [HANDOFF-FLASH-FIT.md](HANDOFF-FLASH-FIT.md). 이 문서는 판독 전에 커밋하고, 결과를 본 뒤 고치지 않는다. 바꿔야 하면 덧붙임으로 쓰고 커밋한 뒤에 읽는다.

## 1. 모델과 조건
모델은 Gemini 3.8 Flash 하나(`gemini-3.8-flash`, 생각 LOW 그대로). 조건은 `scripts/conditions.mts`에 있다.

| 코드 | 설정 | 설정 이름 | 한 답의 요청 |
|---|---|---|---|
| f38-F1 | A 평평한 양식 + B 생김새 + C ULTRA_HIGH | `gemini-3.8-flash@1+media-ultra_high+form-flat+hints` | 1 |
| f38-F1s | B + C + 종류별로 나눠 묻기 (1b) | `gemini-3.8-flash@1+media-ultra_high+split-by-kind+hints` | 종류 수(TI4 5, 아그리콜라 4) |
| f38-F2 | F1과 같은 설정, 생김새 문장 수정판(`kind-looks-v2`) | F1과 같음, 판독기 정보의 `kindHints`가 v2 | 1 |
| f38-F3 | D 확대해서 읽기 | 3단계에서 필요할 때만, 덧붙임으로 정하고 커밋한 뒤 | 5 |

- 1b를 거쳐 2단계에서 생김새를 고치면, 다시 읽는 조건은 F1s 설정에 수정판 문장이다(덧붙임으로 코드 `f38-F2s`를 더한다).
- 기본 판독기는 Claude 그대로다. 예전 Gemini 요청(기준 `@1`)의 해시는 26회차 코드에서도 같다(`tests/gemini-box-reader.test.ts`, HEAD `d30ef29` 코드로 낸 값과 같음을 확인).

## 2. 생김새 문장 (`gamepacks/kind-looks.json`, 판 `kind-looks-v1`)
인계 문서는 게임 팩 원본(`docs/research/game-specs-120/games/*.json`)에 칸을 더하라고 했다. 그 원본 파일은 SHA-256으로 생성 파일(`game-essentials.json`·manifest), 복원 프로필의 근거, 수정 장부에 묶여 있어, 칸 하나를 더하면 그 해시가 모두 바뀌고 사진 정의 해시까지 바뀔 수 있다. 그래서 **같은 게임·종류 id로 묶은 손으로 쓴 별도 원본 파일**에 두고 Gemini 어댑터만 읽는다(생성 파일이 아니다). Claude 요청과 예전 요청은 바뀌지 않는다.

쓴 규칙: 종류마다 15단어 이내, 실물 구성품에 늘 참인 것(모양, 재질, 상대 크기, 다른 종류와 다른 점). 좌표·개수·사진 하나의 사정은 쓰지 않는다. 문장을 쓰기 전에 정답 상자 자리를 잘라 실물 모양을 확인했다(TI4 지휘 토큰은 삼각형, 교역품은 상자 무늬 둥근 원반, 스플렌더 듀얼 특권은 세워진 두루마리 조각, 스페이스 베이스 표지는 작은 반투명 큐브, 사그라다 은총은 투명 유리 구슬, 아그리콜라는 원반·큐브·원기둥·막대). 다섯 게임 19종류 전부:

| 게임 | 종류 | 문장 |
|---|---|---|
| agricola | cards | rectangular cards with a yellow, orange or red border, a title and a picture |
| agricola | farm | square cardboard tiles: wood, clay or stone rooms, or brown ploughed fields |
| agricola | goods | small wooden pieces: cubes, discs, cylinders or animal shapes, often several on one space |
| agricola | people | player-colour wooden family discs or figures, thin fence sticks and stable pieces |
| sagrada | cards | rectangular tool and objective cards with printed text and artwork |
| sagrada | dice | small translucent dice in red, yellow, green, blue or purple |
| sagrada | tokens | clear round glass favor beads, or round score markers on the score track |
| sagrada | windows | player board framing a pattern card, a grid of 4 by 5 cells |
| space-base | dice | six-sided dice, larger than the small marker cubes |
| space-base | markers | tiny translucent coloured cubes on player board tracks or on cards |
| space-base | ships | narrow rectangular ship and colony cards, often tucked so only an edge shows |
| splendor-duel | cards | rectangular jewel and royal cards with gem artwork, costs and crowns |
| splendor-duel | privileges | upright ivory-coloured scroll figures standing on the table, not flat chips |
| splendor-duel | tokens | round flat chips with a coloured rim: gems, pearls or gold |
| twilight-imperium-4 | cards | rectangular cards: planets, technologies, strategies, objectives, often laid in rows |
| twilight-imperium-4 | command | flat triangular cardboard token with a faction symbol, in a player colour |
| twilight-imperium-4 | systems | large hexagonal cardboard tiles showing space, planets or anomalies |
| twilight-imperium-4 | trade | small round cardboard disc with a crate symbol, not triangular |
| twilight-imperium-4 | units | small plastic ships, ground forces and structures in a player colour |

요청문에는 `How each kind looks: k0 …; k1 …; ….` 한 줄로, 마지막 지시 문단 바로 앞에 붙는다.

## 3. 시범과 단계
시범 사진 2장(`twilight-imperium-4-3704115`, `agricola-9104426-large`), 3회씩 6답. 1~3단계는 같은 6답을 본다.

| 단계 | 유료 요청 | 성공 기준 | 실패하면 |
|---|---|---|---|
| 1 형식 (F1) | 6 | 6답 모두 칸 비움 0, 양식 밖 답 0, 사진 1장 0.015달러 이하(지금 가격) | 칸 비움이 있는 답이 2답 이상이면 1b. 1답이면 기준 미달로 적고 2단계로 간다. 양식 밖 답이 나오면 그 조건은 멈추고(`run.sh` 종료 8) 보고한다 |
| 1b (F1s) | 27 | 6답 모두 칸 비움 0 | 멈추고 보고 |
| 2 이름 | 0 | 답마다 종류 혼동 줄 1개 이하, TI4 답마다 지휘 토큰 4개 중 3개 이상 제자리 | 생김새 문장을 한 번 고쳐(`kind-looks-v2`, 덧붙임과 커밋 뒤) 6답 다시 읽음(F2 6회, F2s 27회). 그래도 미달이면 멈추고 보고 |
| 3 작은 것 | 0 | 6답 중 5답 이상 통과(제자리 90% 이상, 틀린 표시 5% 이하) | D(F3)를 만들어 시범 6답(30회). 기준 같음. 미달이면 멈추고 보고. 1b 길에서는 D를 정하지 않았으므로 멈추고 보고 |
| 4 전체 | 18 (D면 90) | 구역 사진 8장 모두 통과가 목표(장마다 세 답 모두 통과) | 통과한 게임과 미달 게임을 나눠 보고 |

- 2·3단계는 그때까지의 마지막 6답(1단계 또는 1b, 2단계에서 다시 읽었으면 그 답)으로 판정한다.
- 4단계는 남은 구역 사진 6장(`agricola-9315170`, `sagrada-9690360-large`, `sagrada-user20190811`, `space-base-9483035`, `splendor-duel-9761570-large`, `splendor-duel-9795357`) × 3회. 판정은 시범 2장을 넣은 8장과 뺀 6장을 따로 적는다(생김새 문장은 시범 2장을 보고 썼다). 기록만 하는 2장은 읽지 않는다.
- 통과 규칙은 23~25회차와 같다(`score.mts`의 PASS: 개수 규칙 제자리 90% 이상, 틀린 표시 5% 이하).

## 4. 틀린 유형 (`scripts/classify.mts`, 무료)
답마다 놓친 필수 물건을 넷으로 나눈다. 순서대로 처음 맞는 것:
1. 칸 비움: 그 종류의 필수 물건이 사진에 있는데 답에 그 종류 줄이 0개.
2. 종류 혼동: 다른 종류 줄이 그 물건 위에 있다(줄의 핀이 물건 상자 안, 또는 상자 겹침 IoU 0.3 이상).
3. 작은 것·가장자리: 보낸 사진에서 면적의 제곱근이 60px 미만(`score.mts`의 크기 구간), 또는 사진 가장자리 1% 안에 닿음.
4. 그 밖.
- 종류 혼동 줄: 핀이 다른 종류의 필수 물건 안에 있고 자기 종류의 필수 물건 안에는 없는 줄.
- 확인: 25회차 f38-S2·f38-R 답을 26회차 코드로 다시 재면 저장된 점수와 같다(`rowList` 칸 빼고 글자까지 같음).

## 5. 한도와 규칙
- 26회차 유료 판독 **최대 요청 160회, 2.00달러**(사용자 확인 2026-12-13). `read.mts`가 보내기 전에 막는다. 가장 많이 드는 길은 약 153회.
- 재시도 0회. 결제·한도 오류(402·429·401·403)가 **한 번** 나오면 `round26/STOP`을 남기고 모든 판독을 멈춘다.
- 요청마다 장부(`~/KeepBoard-private/round19/calls.json`, `round:26`)에 먼저 적는다. 시작 시점 장부 412건(25회차 누적 119회).
- 답·점수는 `~/KeepBoard-private/round26/`. 25회차 폴더는 건드리지 않는다.
- 정답(`round21/truth`)과 채점(`score.mts`는 25회차 복사본, 답 위치·회차 번호만 다름)은 고치지 않는다.
- 값은 지금 가격(입력 0.75, 출력 3.75달러/100만 토큰)과 2027-01-01 가격(1.50, 7.50)을 함께 적는다. 목표는 사진 1장 0.03달러 이하.
- 커밋은 하되 푸시하지 않는다. main 병합·운영 배포 없음. 키 파일은 열지 않는다.

## 덧붙임 1 (2026-12-14, 판독 전에 커밋): 원인 확인용 두 조건
1b에서 멈춘 뒤 저장된 답을 다시 보니, 종류를 통째로 비운 Flash 답은 모든 줄의 구역이 요청문 첫 문장의 선택 구역 하나였다(LOG "원인 다시 보기"). 사용자 지시(2026-12-14)로 두 조건을 시범 2장 × 3회(각 6답, 요청 6회)로 읽는다. 위 단계표와는 별개의 확인이며, 결과로 2~4단계를 이어 가지 않는다.

| 코드 | 설정 | 설정 이름 | 견주는 25회차 조건 |
|---|---|---|---|
| f38-U1 | ULTRA_HIGH + 전체 장면 요청(`scene:'whole'`) | `gemini-3.8-flash@1+media-ultra_high+scene-whole` | f38-R (ULTRA_HIGH만): 통과 2/6, 선택 구역만 적은 답 3 |
| f38-TH | 기준 요청 + 생각 HIGH | `gemini-3.8-flash@1+think-high` | f38-B (LOW): 0/6, f38-T (MEDIUM): 2/6 |

- 전체 장면 요청은 두 곳만 바꾼다. 첫 문장 `Observe this <game> photograph, selected area <area> (<partition>).` → `Observe this <game> photograph: the whole photographed scene, every area listed below.` 그리고 맨 끝에 한 문장: `The scene is every area listed above, not one selected area: include the objects of all those areas, wherever they lie in the photograph.` 그 밖의 글자와 답 양식은 f38-R과 같다(시험으로 고정). 평평한 양식과 생김새 문장은 쓰지 않는다(한 번에 한 가지만 바꾼다).
- 적는 것: 통과한 답, 제자리 합, 틀린 표시 합, 틀린 유형 네 칸, 선택 구역만 적은 답의 수(모든 줄의 `ar`이 선택 구역), 사진 1장 값(지금·2027년 가격), 시간.
- 가설의 판정: U1에서 선택 구역만 적은 답이 0이면 "첫 문장이 원인"과 맞는다. f38-R과 같이 남으면 맞지 않는다. 6답이라 통과 수의 작은 차이는 단정하지 않는다.
- 한도·재시도·장부·중단 규칙은 위와 같다(26회차 합계 요청 160회, 2.00달러. 시작 시점 33회, 0.2115달러). 두 조건은 하위 에이전트 둘이 따로 읽는다. 장부와 `spend.json`은 잠금으로 함께 쓴다.
