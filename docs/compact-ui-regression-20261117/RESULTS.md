# 회귀 수정·측정 보강 결과

**최종 전체 `npm test`: 1776개 중 1775 PASS, 실패 0·취소 0·skip 1. `npm run build` exit 0.**

첫 완료 전수1771 PASS·4 FAIL·1 skip은 별도 로그로 보존했다. 네 실패는 기존 검사 helper가 새 공통 더미 칩을 펼치지 않은 탐색 누락이며 원 ID/선택/불변 단언을 유지해 보수했다.

VERIFIED — 기준 `61a341174d958d82df4ebe4f9cab44b08e960f15` → 이번 최종 소스. 유료 판독·재채점·판정 로직·운영 배포 변경 0. 실제 Chrome DSF2, P=390×844 / L=844×390의 동일 11저장본을 비교했다. 실제 iPhone Safari와 새 사진 인식 정확도는 미검증이다.

## 신규 측정 전→후

각 칸은 **P / L**이며 같은 정의(v1.3)로 비교했다. 질문형 문구에는 닫힌 summary 자체도 포함한다. 단어·문구는 스크롤 밖을 포함한 표시 DOM을 센다.

| 화면 | 단어 중간 끊김 | 종류값과 같은 카드 제목 | 질문형 상태 문구 |
|---|---:|---:|---:|
| 루미큐브 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 |
| 사그라다 | 0→0 / 0→0 | 0→0 / 0→0 | 4→0 / 4→0 |
| 하나비 | 0→0 / 0→0 | 0→0 / 0→0 | 3→0 / 3→0 |
| 아줄 | 0→0 / 0→0 | 0→0 / 0→0 | 6→0 / 6→0 |
| 카르카손 | 0→0 / 0→0 | 0→0 / 0→0 | 8→0 / 8→0 |
| 도미니언 | 0→0 / 0→0 | 0→0 / 0→0 | 17→0 / 17→0 |
| 7원더스 | 0→0 / 0→0 | 0→0 / 0→0 | 18→0 / 18→0 |
| 로스트 시티 | 0→0 / 0→0 | 0→0 / 0→0 | 18→0 / 18→0 |
| 젝스님트 | 0→0 / 0→0 | 0→0 / 0→0 | 1→0 / 1→0 |
| 바퀴벌레 포커 | 0→0 / 0→0 | 0→0 / 0→0 | 1→0 / 1→0 |
| 마치코로 | 19→0 / 4→0 | 4→0 / 4→0 | 1→0 / 1→0 |

**22조건 모두 신규 세 항목 0, 이름/값 넘침 0**이다. 마치코로의 단어 끊김은 P19/L4→0, 종류 제목은 P4/L4→0이다. 이름 필드만 제목으로 쓰고 다른 원문은 한 줄 칩으로 내려가며, 같은 값의 분포에 따른 억제는 제거했다. 단어는 최소10px까지 줄인 뒤 말줄임하므로 긴 단어 전체를 항상 보인다는 뜻은 아니다. 전체 이름은 title/aria-label과 상세에서 유지한다.

## 기존 측정·첫 화면

각 칸은 P / L. 빈 면은 이미 읽지 못한 값을 그대로 포함하며 새 인식 성공으로 세지 않는다.

| 화면 | 이름 넘침 | 값 넘침 | 빈 면 | 페이지 높이(px), 전→후 P / L |
|---|---:|---:|---:|---:|
| 루미큐브 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 2580→2580 / 1881→1881 |
| 사그라다 | 0→0 / 0→0 | 0→0 / 0→0 | 1→1 / 1→1 | 1409→1267 / 1082→1051 |
| 하나비 | 0→0 / 0→0 | 0→0 / 0→0 | 1→1 / 1→1 | 1409→1267 / 1082→1051 |
| 아줄 | 1→0 / 1→0 | 0→0 / 0→0 | 10→10 / 10→10 | 1409→1267 / 1082→1051 |
| 카르카손 | 0→0 / 0→0 | 0→0 / 0→0 | 6→6 / 6→6 | 1465→1323 / 1138→1107 |
| 도미니언 | 0→0 / 0→0 | 0→0 / 0→0 | 34→34 / 34→34 | 1465→1323 / 1138→1107 |
| 7원더스 | 0→0 / 0→0 | 0→0 / 0→0 | 1→1 / 1→1 | 1409→1267 / 1082→1051 |
| 로스트 시티 | 0→0 / 0→0 | 0→0 / 0→0 | 9→9 / 9→9 | 1465→1323 / 1138→1107 |
| 젝스님트 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 1277→1268 / 1420→1389 |
| 바퀴벌레 포커 | 0→0 / 0→0 | 0→0 / 0→0 | 0→0 / 0→0 | 1699→844 / 1843→881 |
| 마치코로 | 1→0 / 0→0 | 0→0 / 0→0 | 1→1 / 1→1 | 1654→1645 / 1709→1678 |

- 구형 scene 7화면의 portrait 판 컨테이너 비율은 모두 **41.5%→59.0%**다. 도구를 기본 닫힌 한 메뉴로 모으고 생성 상태 문구를 닫힌 진단에 보존했다. 비율은 viewport와 판 컨테이너의 교집합 합집합이며 footer 가림을 제외한 정확한 그림 픽셀 면적은 아니다.
- 바퀴벌레 포커 기본 `templateDisplays`도 기존 `TemplatePileChip`으로 8칩을 한 가로 행에 놓았다. 각 칩148×96px, 같은 y좌표, 끝 칩까지 스크롤 접근을 확인했다. 이 별도 더미 화면의 판 컨테이너 비율은 P48.5%→12.9% / L11.2%→23.9%로, 불필요한 세로 상자가 줄었다.
- 일반 행동 요구는 11화면 모두 전후0이다. 원시 `conventionalActions`에 루미큐브의 원 타일 선택58버튼이 포함되며 전후58로 보존된다. 허용된 카드 탭을 정정 요구로 재분류하지 않았다.
- 사진 예외 안내는 카르카손·도미니언·로스트 시티 각1건/버튼2개로 두 방향 모두 **안내3건/버튼6개 유지**다.

## compact-face-audit

동일117계약·421종류×4시나리오=1684사례, 동일 caseSHA/input pins로 다시 실행했다. 칩이 있으면 “이름 미확인만”과 빈 면으로 세지 않는다.

| 시나리오(적용 사례) | knownButEmpty | 이름 미확인만 | 알려진 값 무표시 | 뒷면을 미확인으로 표시 |
|---|---:|---:|---:|---:|
| 채움(421) | 25→25 | 0→0 | 25→25 | 0→0 |
| 이름만 미확인(215) | 0→0 | **7→9** | **9→9** | 0→0 |
| 모두 미확인(421) | 0→0 | 0→0 | 0→0 | 0→0 |
| 뒷면(169) | 0→0 | 0→0 | 14→14 | 0→0 |

7→9는 `grand-austria-hotel:rooms`와 `res-arcana:places`의 선언된 이름 미상 제목을 기존 “미확인 1”에서 “이름 미확인”으로 통일한 결과다. 두 사례는 전후 모두 알려진 값 무표시였으며 각각 색 전용·종류명과 같은 칩 생략/비지원 표식이다. 새로 잃은 알려진 값은 없다. 증가 자체는 숨기지 않으며, 이 감사 수치를 인식 정확도로 사용하지 않는다. 전체 사례별 변화는 private `audit-comparison.json`에 있다.

## 회귀·저장·pin

- 실제 **22/22 정정→저장 완료→새로고침**: 각 대상 하나만 변경, 나머지 원 실물·ID·evidence·receipt 유지, snapshot 추가 확인. 원11저장본은 모두 불변이며 정정은 격리 복제 기록에만 했다.
- 고정 재생: Azu25/SG15/Han5/Code25, native17묶음/58타일, Machi40원ID, Six4줄/20ID·숫자 위반0 유지. 추가 저장 표시 Cock21ID/8더미·Machi40ID/16구조·Six20ID/4줄 유지. 이는 물리 배치 정답 인증이 아니다.
- 보호334파일·원11저장본 및120정의/index bytes 불변. 생성기는 `RUMMIKUB_COLORS` literal 값만 pin하고 추가했던 Approved Rummi 전체파일 예외를 삭제했다. native의 무관 변경은 허용하고 색 변경·순서 변경·비literal은 거절한다.
- Astra 공용 이름 fixture 실제 Chrome12/12, 최종 측정 fixture18/18. audit6/6·photo definitions7/7 및 worker 직접검사 통과; 중복 실행 수는 합산하지 않는다. 전체 게이트 결과는 상단에 기록한다.

첫 전체 실행 중 실제 Chrome에서 기본 더미 경로가 남은 것을 발견해 검사를 중단(exit130)하고 해당 경로를 수정했다. 중단 로그는 별도 보존했고 최종 소스 전체 검사를 처음부터 재실행했다. 느린 저장 검사를 축소하거나 건너뛰지 않았다. Node 전수의 브라우저 전용 skip은 감독 실제 Chrome fixture 실행 근거와 구분한다. 빌드에는 기존 큰 chunk 경고가 남는다.

## 캡처

[22쌍 비교 갤러리](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/comparison.html) · [원시 근거·SHA·재현](EVIDENCE.md) · [읽을 diff 세 곳](REVIEW_GUIDE.md)

| 화면 | P 전 | P 후 | L 전 | L 후 |
|---|---|---|---|---|
| 루미큐브 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-01-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-01-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-01-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-01-landscape.jpg) |
| 사그라다 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-02-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-02-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-02-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-02-landscape.jpg) |
| 하나비 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-04-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-04-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-04-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-04-landscape.jpg) |
| 아줄 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-05-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-05-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-05-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-05-landscape.jpg) |
| 카르카손 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-06-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-06-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-06-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-06-landscape.jpg) |
| 도미니언 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-07-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-07-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-07-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-07-landscape.jpg) |
| 7원더스 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-08-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-08-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-08-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-08-landscape.jpg) |
| 로스트 시티 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-10-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-10-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/final-pool-10-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/final-pool-10-landscape.jpg) |
| 젝스님트 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/mechanism-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/mechanism-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/mechanism-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/mechanism-landscape.jpg) |
| 바퀴벌레 포커 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/holdout-1-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/holdout-1-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/holdout-1-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/holdout-1-landscape.jpg) |
| 마치코로 | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/holdout-3-portrait.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/holdout-3-portrait.jpg) | [전](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/before/captures/holdout-3-landscape.jpg) | [후](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/after/captures/holdout-3-landscape.jpg) |

큰 JSON·로그·소스 사본·이미지는 Git 밖 private에 보존했다. 로컬 커밋 해시는 최종 답변에 기록한다. 새 제품 테스트 모드·공개 게시·운영 배포는 추가하지 않았다.
