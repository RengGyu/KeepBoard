# 방향 미확인 판의 무료 재생

검증용 커밋 `ad08da1`에서 공통 검증기는 모델이 보이는 지형지물로 판을 연결했지만 방향만 null로 남긴 경우를 다룬다. 한 사진·한 판에서 게임 계약의 한 칸 주소와 실물 중심을 대응시킨다. 완전히 보이는 단일 칸 실물 3개 이상이 두 독립된 축에 퍼져 있고 방향이 일치해야 한다. 축이 거의 일직선이거나 반사·중복·충돌이 있거나, 맞춘 위치가 어느 한 실물의 중앙 절반 밖이면 보류한다. 판 수락 후에도 근거로 쓴 실물에만 주소를 부여한다. 부분 가림 배치와 확인되지 않은 셀은 종전 처리로 남는다. 저장 원응답과 판독 요청을 변경하지 않는다.

## 감독 재실행

보관 응답 123건(사진 63장)에 6회차 B의 4건(다른 사진 2장)을 더한 127건·65장이다. 공간 응답은 63건·29장이다. 기존 계약 판 20개와 주소가 있는 배치 185개, 기존 관계·셀을 비교했다. 손실·변경 0건, 요청 변경 0건이다. 새로 연결된 것은 코드네임 1개 판과 25개 배치뿐이었다(기존 사진 1장·응답 1건). 감독은 원사진을 열어 다섯 줄의 단어와 칸을 별도로 전사한 뒤, 각 실물 바운딩 박스의 사진상 위치와 해당 칸의 단어를 25건 모두 대조했다. 맞음 25, 틀림 0, 판정 불가 0이다. 이 결과만으로 새 사진에서의 효과를 판정하지 않았다.

| 게임 | 재생 원응답 | 독립 사진 | 신규 판 | 신규 배치 | 맞음 / 틀림 / 판정 불가 | 기존 손실·변경 |
|---|---:|---:|---:|---:|---:|---:|
| akropolis | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| arkham-horror-3 | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| azul | 5 | 3 | 0 | 0 | 0 / 0 / 0 | 0 |
| blokus | 6 | 2 | 0 | 0 | 0 / 0 / 0 | 0 |
| calico | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| carcassonne | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| cockroach-poker | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| codenames | 2 | 1 | 1 | 25 | 25 / 0 / 0 | 0 |
| concordia | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| coup | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| dominion | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| five-tribes | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| hanabi | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| istanbul | 3 | 2 | 0 | 0 | 0 / 0 / 0 | 0 |
| king-of-tokyo | 6 | 2 | 0 | 0 | 0 / 0 / 0 | 0 |
| kingdomino | 7 | 5 | 0 | 0 | 0 / 0 / 0 | 0 |
| lost-cities | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| machi-koro | 3 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| mage-knight | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| orleans | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| pandemic | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| patchwork | 10 | 3 | 0 | 0 | 0 / 0 / 0 | 0 |
| race-for-the-galaxy | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| rummikub | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| sagrada | 5 | 3 | 0 | 0 | 0 / 0 / 0 | 0 |
| seven-wonders | 3 | 2 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| seven-wonders-duel | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| six-nimmt | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| small-world | 8 | 2 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| space-base | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| splendor-duel | 2 | 1 | 0 | 0 | 0 / 0 / 0 | 0 |
| stone-age | 8 | 2 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| ticket-to-ride | 12 | 7 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| tiny-towns | 6 | 2 | 0 | 0 | 0 / 0 / 0 | 0 |
| voidfall | 1 | 1 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |
| wingspan | 12 | 7 | 0 | 0 | 0 / 0 / 0 | 공간 응답 없음 |

## 계기와 한계

아줄은 같은 6회차 사진 1장의 high 응답에서 패턴 줄과 벽 줄이 계약상 모두 오른쪽으로 진행한다. 그런데 실제 응답 좌표에서 두 진행 방향은 171.03° 어긋난다. 허용 오차를 넣어도 첫 줄의 가로 변화 범위는 −0.14575~−0.02925, 다른 줄은 +0.016~+0.124다. 하나의 방향을 선택할 수 없어 기존의 photo-local 기록을 유지했다. 사그라다 같은 회차 사진 1장은 애초에 판 인스턴스가 없어 추론할 수 없다. [판 누락 진단](P3.md)

마지막 소스에서 감독이 저장 후 재검증·중복 및 충돌 거절을 포함한 전용 테스트 11/11을 직접 실행했다(합성 테스트, 독립 사진 0장). 이전 후보에서 실행한 집중 시험 묶음과 구분했다. 후속 새 사진 2장에서는 저·고강도 4회를 실행했다. 같은 high의 구조 3→3/6, 값 9→9/10, 기존과 후보 모두 잘못 연결된 배치 3건(1장)이었다. 두 채점자의 문항 판정은 32/32 일치했다. [새 사진 결과](P2-TRIAL-RESULTS.md)

보관 원문과 답안 파일은 그대로 두고 결과를 새 폴더에 기록했다. 기준·후보 검증기와 입력 원장 SHA는 `/Users/jeonggyuju/KeepBoard-private/goal-seventh/p2/supervisor-final/summary.json`에 있다.

- `p2/supervisor-final/summary.json` SHA-256 `fd15ccc8f124717885d1eed9fd8710f83e8282c6fd4871e991c2a6c80cb6bf59`.

- `resume/codenames-source-read.json` SHA-256 `68af1d461664cb7c4bd1a1e22e1598e6beac67d6bbc85713e43224b7295fa7b8`.

- `resume/p2-final-source-check.json` SHA-256 `2dbef3bbcac45a918e39e31dfae13da8cadb878da70b1c6c1ea03ac33f0c1e5a`.

- `p2/B-geometry-contradiction.json` SHA-256 `215264ec98e9aa6b1da1217f13dbdd06b5831ec6c76fc63e7dfa50b5df924c96`.

- `resume/final-targeted.log` SHA-256 `b05a5f36a8c90cb8f8ff313ba2dac39f0f357094b6a4415fd87c6e8665b4bf9d`.


재실행 때는 제품 작업 트리 대신 동결한 검증 소스를 지정한다. 실행기 `goal-seventh/p2/replay.mts`에 `--before /Users/jeonggyuju/KeepBoard-private/goal-sixth/supervisor/delivery-source/shared/spatialObservation.ts`와 `--after /Users/jeonggyuju/KeepBoard-private/goal-seventh/resume/gate-source/shared/spatialObservation.ts`, 이전에 없던 `--out` 폴더를 전달한다. 두 버전의 검증기와 추론 함수 SHA는 감독 재생 원장에 있다. 이후 원문은 같은 회차의 새 폴더로만 출력한다.

독립 격리본 `ad08da1`에서 감독이 전체 `npm test` 1,954/1,954(실패·건너뜀 0), `npm run build` 종료코드 0을 확인했다. 테스트에는 6회차와 동일한 전체 파일 목록 방식과 동시성 2를 사용했다. 전용 브라우저 프로필은 종료 후 해시를 남기고 정리했다. 전체 로그의 SHA-256은 테스트 `11e4a4fd85447782ae42e3cf1dfc0d6440ebd5122ddd9ff1a172ddc20e06ee8e`, 빌드 `8f2af8b45050a7ad48c914128a6f7eea3fc9413a5abd2f11940ab27fbd09c281`다.
