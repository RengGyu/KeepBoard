# 카드 면 간소화·남은 행동 요구 제거

완료. **표시 계층과 사진 단위 선택 안내만 변경**했다. 유료 호출·배포·재채점 0. 순서·축·질문 정책/shared/server/프로필 및 저장본 원값·ID·receipt는 불변이다. 기준 커밋 `a425774`.

## 화면별 전 → 후

Chrome 390×844 / 844×390, deviceScaleFactor 2. ①은 기본 접힘 화면의 enabled 상태 입력·연결·재촬영 요구 수이며 저장·카드/더미 탐색·탭·접힘 메뉴·전역 내비게이션을 제외한다. 첫 두 화면도 최종 전부0이다. ②는 이름을 제외한 압축 값의 `scrollWidth > clientWidth`; 숨긴 속성도 감소에 포함된다. 실제 숫자는 카드/ancestor 경계를 넘어서 잘리는지도 추가 확인했다. ③은 CSSpx 페이지 높이. 전후 측정 원소 목록은 private에 보존했다.

| 화면 | ① 행동 요구 | ② 잘린 값 | ③ 페이지 높이 | 캡처 |
|---|---:|---:|---:|---|
| 젝스님트 390 | 6 → 0 | 20 → 0 | 2002 → 1277 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/six-nimmt-390.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/six-nimmt-390.jpg) |
| 젝스님트 844 | 6 → 0 | 20 → 0 | 2143 → 1420 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/six-nimmt-844.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/six-nimmt-844.jpg) |
| 바퀴벌레 포커 390 | 16 → 0 | 0 → 0 | 3931 → 1699 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/cockroach-poker-390.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/cockroach-poker-390.jpg) |
| 바퀴벌레 포커 844 | 16 → 0 | 0 → 0 | 4023 → 1843 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/cockroach-poker-844.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/cockroach-poker-844.jpg) |
| 마치코로 390 | 11 → 0 | 48 → 0 | 3347 → 1653 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/machi-koro-390.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/machi-koro-390.jpg) |
| 마치코로 844 | 11 → 0 | 32 → 0 | 3105 → 1709 | [전](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/before/machi-koro-844.jpg) · [후](/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/after/machi-koro-844.jpg) |

모든 최종 화면에서 숫자 잘림0·카드 안쪽 clipping0·이름의 break-all/anywhere0·헤더 가림0. 마치코로390의 알려진 이름은 최소6자 이상 또는2줄 전체 표시(최소10px), 전체 이름은 aria/title·정정창에 유지한다. 젝스님트5장 줄은 넘침 없이4줄 모두 오름차순이다.

## 바뀐 표시

- 이름/주값1/보조값1/미확인 n만 남겼다. 색은 띠, cardType 등은 상세. 보조 라벨은 짧게 하고 값은 줄이지 않는다.
- 축 미확정 row/column도 공유 원순서대로 가로. 더미는 이름1회+×n의 한 카드 칩이며 탭해서 원 실물 목록을 연다.
- 연결·소유자·차례·중단 지점·촬영 도구는 기본 닫힌 `기록 정리(선택)` 한 곳으로 이동. 같은 출처의 회원은 합쳐 일괄 연결한다. DEV 붙여넣기는 production bundle에서 제외된다.
- 사진 안내는 앞면 관측/유효 input bbox의 요청된 적용 가능 visible 속성에서 **미독 > 50%**, 또는 명시 실패일 때만 한 줄. 정확히50%/분모0은 실패 명시가 없으면 조용하다. 닫기/다시 찍기는 선택이며 답하지 않아도 저장한다. 이 저장본3종에는 안내가 없다.

## 회귀 유지

| 항목 | 최종 무료 재생/화면 확인 |
|---|---|
| 아줄 / 사그라다 / 하나비 / 코드네임 | 25 / 15 / 5 / 25 유지, 값·basis·미확인·회원 signature 동일 |
| 루미큐브 | 17묶음·58타일, 원 ID 유지 |
| 마치코로 | 40고유 실물, 중복0. 닫힘22개 직접+9더미, 더미 펼침으로18개 추가 원 ID를 각1회 확인 |
| 젝스님트 | 4줄·20원 ID·오름차순·숫자 순서 위반0 |
| 정정 → 기록 → 저장 → 새로고침 | 두 크기×3게임6흐름 성공. 선택 실물의 printedName만 변경, 다른 실물·원 ID·receipt·evidence 동일 |

기존 저장본9개 재생과 Chrome 실제 저장본3개를 사용했다. 사진 정답 채점이나 은퇴한18영역 점수는 실행·수정하지 않았다. 보호325파일 SHA와 원 저장 세션3개 assertion SHA를 대조했다.

## 검사·기록

- Sol1 관련 `npx tsx --test` **49/49**, root 최종 확장 검사 **27/27**. 서로 다른 범위로 기록하며 Sol2의9건은27건에 포함된다. 테스트 수는 인식 정확도가 아니다.
- **최종 `npm run build` 통과**(타입검사 포함), diff 검사 통과. 기존500kB 청크 경고는 남는다.
- 확장 회귀가 구형 사진 전용 화면의 업로드 재시도 숨김을 발견했다. 감독이 `generic && drawing`에만 새 도구 배치를 적용해 교정했고, 기존 재시도/원bytes/scope/유료0 단언을 그대로 통과했다. Sol1 동결과 이 한 파일 후속은 분리 기록했다. 최종6화면 DOM/원값 SHA도 재대조했다.
- source SHA·명령·검증 범위: [verification.json](verification.json), [source-inventory.json](source-inventory.json), [측정](metrics.json), [캡처 SHA](captures.json).
- 모든 새 로그·소스 사본·큰JSON은 Git 밖 `/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116`에 두었다. 공개 저장소에는 짧은 결과·경로·SHA만 남긴다. 이전 커밋의 자료는 되돌리지 않았다.
- [읽을 diff 세 곳](REVIEW_GUIDE.md) · [Sol1 인계](sol1/README.md) · [Sol2 인계](sol2/README.md).

## 남은 제한

1. 긴 이름 일부는6자 이상 보인 뒤 말줄임된다. 전체는 상세/정정창에서 본다.
2. 원 이름 값이 없는 카드는 ‘이름 미확인’으로 남는다. 종류·색으로 이름을 만들지 않았다.

실폰 Safari·새 판독 정확도·실제 재촬영 품질은 이번 범위 밖이다.
