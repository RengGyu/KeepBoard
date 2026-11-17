# 실물 정체성·해당 속성 선언 결과

> 이 문서는 선언 구현 직후의 역사적 측정이다. 사용자 요청에 따른 미선언 손실 복구와 현재 최종 상태는 [후속 결과](../undeclared-recovery-20261117/RESULTS.md)를 따른다. 아래 25→30 감소 한계는 후속에서 해소됐으며 당시 원시 근거는 보존한다.

**전체 `npm test`: 1785개 중 1784 PASS · 실패 0 · 취소 0 · browser skip 1. `npm run build` exit 0.**

VERIFIED — 기존 파이프라인으로 **117게임·421종류 초안**을 생성했다. 정체성은 **17종류 선언 / 404종류 미선언(116게임)**이다. 분류259, 하위 종류 비해당1종류를 선언했다. 모든 종류를 확정했다는 뜻은 아니다. 명시2 / 규칙 초안264 / identity와 category가 모두 미선언155(93게임), 게임 전체가 미선언인 경우12게임을 별도로 구분한다.

유료 판독·재채점·운영 배포0. 기존 판독 계약·검증·요청 적용성·source/schema/profile pin은 바꾸지 않았다. 원값은 상세에 유지하며 compact 표시만 새 선언을 소비한다. 신규 선언의 근거는 기존 계약/작성 profile/공식 자료이며 저장 사진 결과로 정책을 만들지 않았다.

## 변경

- `tools/readouts/generate.py --presentation-only`가 기존421 계약과 작성 profile을 읽어 표시 계약·근거·미선언 이유를 생성한다. 같은 명령의 결과는 byte 재현된다. exact pack/version/game/edition/source/schema가 맞는 선택 게임 데이터만 클라이언트로 전달한다.
- 공통 selector는 선언 identity 우선순위의 첫 알려진 값을 제목으로 쓴다. 전부 미상이면 첫 속성 라벨+미확인, identity 미선언이면 기존 이름 계열 fallback이다. 분류 칩은 identity가 미상일 때만 보이며 generic string 승격·분포 추측은 없다. 일반 면·더미에 같은 selector를 쓴다.
- 알려진 정확 subtype에만 표시용 비해당 mask를 적용한다. Machi landmark의 activationNumber 미확인을 제외하고, 미상 subtype은 임의로 제외하지 않는다. 칩의 box-sizing을 padding 안으로 고쳤으며 원문 한 줄 말줄임·단어 경계/최소10px은 유지했다.

## 같은22조건 전→후

P=390×844 / L=844×390, Chrome157 DSF2, 같은 원11저장본이다. 각 칸은 **P / L**. 원시 함수v1.4와 캡처를 모두 보존했다. 칩 반복은 같은 종류·속성·원문의 두 번째 이후이며 스크롤 밖 표시 DOM도 센다. 비해당 배지의 변경 전 ID는 실제 이전 selector의 qualified 원 실물별 출력을 동결했다.

| 화면 | 단어 중간 끊김 | 종류값 제목 | 질문형 상태 | 칩 반복 | 비해당 미확인 |
|---|---:|---:|---:|---:|---:|
| 루미큐브 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 사그라다 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 하나비 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 아줄 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 카르카손 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 18→0 / 18→0 | 0→0 / 0→0 |
| 도미니언 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 1→0 / 1→0 | 0→0 / 0→0 |
| 7원더스 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 8→8 / 8→8 | 0→0 / 0→0 |
| 로스트 시티 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 젝스님트 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 바퀴벌레 포커 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 1→0 / 1→0 | 0→0 / 0→0 |
| 마치코로 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 25→3 / 25→3 | 8→0 / 8→0 |

**기존3항목 모두0 유지. 칩 반복 총106→22, 비해당 미확인16→0.** 남은 칩 반복은 identity가 미상인 7원더스 P8/L8, 마치코로 P3/L3이다. 반복을 근거로 숨기지 않았다. 이름/값 overflow와 부모 padding 침범 측정은22조건 모두0이다. 실제 카드 content box 경계도22조건·28칩을 검사하여 경계 밖0을 확인했다. 사진 단위 예외 안내는 카르카손·도미니언·로스트시티의 방향별3건/버튼6개를 유지했다.

## compact-face-audit

기존 네 시나리오를 보존하고 선언 정체성 전부 미상421 + 정확 subtype literal2를 추가해 **2107사례**, 동일 caseSHA로 전후 비교했다.

| 항목 | 전 | 후 |
|---|---:|---:|
| 알려진 선언 identity가 제목이 아님 (33 적용 사례) | 32 | 0 |
| 비해당 속성의 표시 미확인 | 2 | 0 |
| 알려진 identity와 분류 칩 동시 표시 | 32 | 0 |

한계도 보존한다. generic 텍스트 칩을 폐기한 결과 filled 비카드의 “알려진 값이 있지만 compact 텍스트가 비어 있음”은 **25→30**이다. 기존 칩이 있던13사례가 비었고, 선언 identity로 채워진8사례가 이를 일부 상쇄했다. 이 사례들은 identity 미선언이며 원값은 상세/저장에 그대로 있다. 전체 사례별 diff를 private에 보존했다. 이를 해결하려고 사진이나 감사 결과에서 정체성 선언을 역추론하지 않았다. 새 사진 정확도·실물 배치 정답·모든117게임의 공식 자료 신규 전수 검증은 하지 않았다.

## 회귀·저장·완료 근거

- 실제 정정→저장→새로고침 **22/22** 확인. 각 격리 복제 기록의 대상 실물 하나만 바뀌고, 나머지 원 ID·실물·receipt·evidence를 유지하며 snapshot을 추가한다. 원11저장본은 수정하지 않았다.
- 고정 재생 Azu25/SG15/Han5/Code25·native17묶음/58타일·Machi40원ID·Six20ID/4줄/위반0 유지. Cock21ID/8더미·Machi40ID/16구조·Six20ID/4줄도 보존했다.
- 보호334파일과 전체 검사 시작/종료 소스 SHA를 비교한다. 기존 six catalogs/판독 validator/요청 적용성/120 photo 정의/profile/source pin은 불변이다.
- root UI/감사 집중41/41, 선언/선택 로딩12/12, 실제 Chrome 측정 fixture23/23 통과. Node browser skip은 실제 Chrome 실행과 구분한다. 전체 게이트는 상단 결과가 최종이다. 빌드의 기존 큰 chunk 경고는 남는다.
- UI worker는 capacity 오류2회로 시작하지 못해 root가 직접 인수했다. 도구가 이미지 대기에서 멈춰 같은 Chrome버전의 별도 headless 프로필로22조건 전체를 다시 저장했다. 정정 검증 도중 reload 전환 오류1회는 저장 API 결과로 해당 흐름을 확인한 후 남은 흐름만 재개했다. 이 중단 로그도 보존했다.

## 미선언 목록·캡처·검토

[정체성 미선언404종류 / 116게임 전체 목록](UNDECLARED.md) · [421행 초안/사유/분류·subtype 미선언 목록](generated-list.json) · [생성기·정확 pin 근거](declarations.md) · [지속 측정 정의](MEASUREMENT.md) · [필독 diff3곳](REVIEW_GUIDE.md)

[22쌍 비교 갤러리](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/comparison.html) · [원시 근거·재현](EVIDENCE.md)

| 화면 | P 전 | P 후 | L 전 | L 후 |
|---|---|---|---|---|
| 루미큐브 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-01-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-01-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-01-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-01-landscape.jpg) |
| 사그라다 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-02-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-02-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-02-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-02-landscape.jpg) |
| 하나비 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-04-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-04-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-04-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-04-landscape.jpg) |
| 아줄 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-05-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-05-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-05-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-05-landscape.jpg) |
| 카르카손 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-06-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-06-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-06-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-06-landscape.jpg) |
| 도미니언 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-07-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-07-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-07-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-07-landscape.jpg) |
| 7원더스 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-08-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-08-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-08-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-08-landscape.jpg) |
| 로스트 시티 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-10-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-10-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/final-pool-10-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/final-pool-10-landscape.jpg) |
| 젝스님트 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/mechanism-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/mechanism-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/mechanism-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/mechanism-landscape.jpg) |
| 바퀴벌레 포커 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/holdout-1-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/holdout-1-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/holdout-1-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/holdout-1-landscape.jpg) |
| 마치코로 | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/holdout-3-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/holdout-3-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/before/captures/holdout-3-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/after/captures/holdout-3-landscape.jpg) |
