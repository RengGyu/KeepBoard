# 모서리 선언 확대 후 같은 응답 재생

제품의 저장 결과를 같은 원응답 131건(독립 사진 67장)으로 다시 만들었다. 질문에 답하기 전 수락 항목 8,325개와 세부 진단이 전후 일치했다. 사라진 기존 수락, 새 오배치, 원응답 변경은 모두 0건이다. 기존 후보의 일곱 질문(4장)에서는 같은 네 점과 오차를 넣었을 때 질문 객체와 출력이 건별로 일치했다.

| 게임 | 전체 응답/사진 | 기존 질문 저장/사진 | 새 질문 저장/사진 | 새 질문 응답/사진(임시 포함) |
|---|---:|---:|---:|---:|
| akropolis | 2/1 | 0/0 | 0/0 | 0/0 |
| arkham-horror-3 | 2/1 | 0/0 | 0/0 | 0/0 |
| azul | 5/3 | 1/1 | 1/1 | 2/1 |
| blokus | 6/2 | 0/0 | 0/0 | 0/0 |
| calico | 2/1 | 0/0 | 0/0 | 0/0 |
| carcassonne | 1/1 | 0/0 | 0/0 | 0/0 |
| cockroach-poker | 2/1 | 0/0 | 0/0 | 0/0 |
| codenames | 2/1 | 0/0 | 1/1 | 1/1 |
| concordia | 1/1 | 0/0 | 0/0 | 0/0 |
| coup | 1/1 | 0/0 | 0/0 | 0/0 |
| dominion | 1/1 | 0/0 | 0/0 | 0/0 |
| five-tribes | 2/1 | 0/0 | 0/0 | 0/0 |
| hanabi | 1/1 | 0/0 | 0/0 | 0/0 |
| istanbul | 3/2 | 0/0 | 2/1 | 2/1 |
| king-of-tokyo | 6/2 | 0/0 | 0/0 | 1/1 |
| kingdomino | 7/5 | 0/0 | 0/0 | 0/0 |
| lost-cities | 1/1 | 0/0 | 0/0 | 0/0 |
| machi-koro | 3/1 | 0/0 | 0/0 | 0/0 |
| mage-knight | 1/1 | 0/0 | 0/0 | 0/0 |
| orleans | 2/1 | 0/0 | 0/0 | 0/0 |
| pandemic | 2/1 | 0/0 | 0/0 | 0/0 |
| patchwork | 10/3 | 0/0 | 0/0 | 0/0 |
| race-for-the-galaxy | 2/1 | 0/0 | 0/0 | 0/0 |
| rummikub | 1/1 | 0/0 | 0/0 | 0/0 |
| sagrada | 5/3 | 1/1 | 1/1 | 2/1 |
| seven-wonders | 3/2 | 0/0 | 0/0 | 0/0 |
| seven-wonders-duel | 1/1 | 0/0 | 0/0 | 0/0 |
| six-nimmt | 1/1 | 0/0 | 0/0 | 0/0 |
| small-world | 8/2 | 0/0 | 0/0 | 0/0 |
| space-base | 4/2 | 0/0 | 0/0 | 1/1 |
| splendor-duel | 2/1 | 0/0 | 0/0 | 0/0 |
| stone-age | 8/2 | 0/0 | 0/0 | 0/0 |
| terraforming-mars | 2/1 | 0/0 | 0/0 | 0/0 |
| ticket-to-ride | 12/7 | 0/0 | 0/0 | 0/0 |
| tiny-towns | 6/2 | 3/2 | 3/2 | 3/2 |
| voidfall | 1/1 | 0/0 | 0/0 | 0/0 |
| wingspan | 12/7 | 0/0 | 0/0 | 0/0 |

121개 저장 작업 중 최종 응답에 질문이 있는 저장은 5건/4장→8건/6장이다. 실제 세션을 재개할 수 있는 52건(29장)에서도 5→8세션에 질문이 남았다. 임시까지 포함하면 7건/4장→12건/8장, 템플릿별로는 7→24질문이다. 아줄 한 저장에는 벽과 바닥, 다섯 준비 줄로 최대 일곱 질문이 생긴다. 새 질문을 무조건 답해야 하는 것은 아니며 한 질문에 네 점, 건너뛰기 한 번이 든다.

## 원사진 대조와 탭 오차

| 게임·사진 SHA | 후보 영역 | 응답 | 기본 맞음/틀림/미확인 | ±3% 20회 맞음/틀림/미확인 | 기본 정답 보류/가능 횟수 |
|---|---|---|---:|---:|---:|
| istanbul 2613fdd6 | city-places | b237e979 | 건너뜀 | 건너뜀 | 0/0 |
| istanbul 2613fdd6 | city-places | fd22bbe4 | 건너뜀 | 건너뜀 | 0/0 |
| codenames 90a8ed17 | public-word-grid | 33712cd6 | 25/0/0 | 333/0/167 | 167/500 |
| tiny-towns ac5fb888 | town-grid | 81286cea | 0/0/31 | 5/0/615 | 0/0 |
| king-of-tokyo 60e5679b | power-card-row | da3a4ac1 | 건너뜀 | 건너뜀 | 0/0 |
| tiny-towns 1b1ed3df | town-grid | 4678e8ff | 1/0/30 | 17/0/603 | 16/20 |
| tiny-towns 1b1ed3df | town-grid | 51ffebaa | 1/0/30 | 21/0/599 | 16/20 |
| azul 9132acb5 | player-wall | 3715:low | 0/0/17 | 0/0/340 | 0/0 |
| azul 9132acb5 | player-floor | 3715:low | 건너뜀 | 건너뜀 | 0/0 |
| azul 9132acb5 | pattern-row-1 | 3715:low | 0/0/17 | 0/0/340 | 0/0 |
| azul 9132acb5 | pattern-row-2 | 3715:low | 0/0/17 | 0/0/340 | 0/0 |
| azul 9132acb5 | pattern-row-3 | 3715:low | 0/0/17 | 0/0/340 | 0/0 |
| azul 9132acb5 | pattern-row-4 | 3715:low | 건너뜀 | 건너뜀 | 0/0 |
| azul 9132acb5 | pattern-row-5 | 3715:low | 건너뜀 | 건너뜀 | 0/0 |
| azul 9132acb5 | player-wall | 715:high | 0/0/65 | 7/0/1293 | 0/0 |
| azul 9132acb5 | player-floor | 715:high | 건너뜀 | 건너뜀 | 0/0 |
| azul 9132acb5 | pattern-row-1 | 715:high | 1/0/44 | 18/0/882 | 2/20 |
| azul 9132acb5 | pattern-row-2 | 715:high | 2/0/44 | 34/0/886 | 6/40 |
| azul 9132acb5 | pattern-row-3 | 715:high | 2/0/45 | 35/0/905 | 10/40 |
| azul 9132acb5 | pattern-row-4 | 715:high | 건너뜀 | 건너뜀 | 0/0 |
| azul 9132acb5 | pattern-row-5 | 715:high | 건너뜀 | 건너뜀 | 0/0 |
| sagrada dbe5bf4f | window-grid | 7812:low | 0/0/25 | 24/0/476 | 0/0 |
| sagrada dbe5bf4f | window-grid | 812:high | 0/0/33 | 24/0/636 | 0/0 |
| space-base aa6ac27f | shipyard-offers | 4284:low | 건너뜀 | 건너뜀 | 0/0 |

기본은 32건 정답, 틀림 0, 판정 불가 0다. 새로 수락한 기본 30건은 코드네임 25개(1장)와 아줄 준비 줄 5개(1장)다. 오차 때만 나타난 실물까지 새로 수락된 서로 다른 관측 31개(2장)를 모두 원사진에서 대조했다. 코드네임의 큰 단어 25개를 실제 5×5 배열에서 행마다 전사하고, 아줄 준비 줄에서 청록 1·노랑 2·파랑 3개의 각 방향과 위치를 확인했다. 새 위치가 정확한 것은 보존 사진의 결과다.

오차 적용 후 전체 정답 518건, 틀림 0, 판정 불가 0, 기본 정답 보류 217/640회다. 같은 사진의 반복 탭은 독립 사진이 아니다. 건너뛴 원인은 일부 줄 또는 도시 끝의 사진 밖 잘림과 공개 파워 카드 시장 자체의 부재였다.

판 0개 조건으로 질문이 뜬 사진은 4장이다. 아줄·사그라다·스페이스 베이스에는 대상이 보였다(스페이스 베이스 시장의 끝은 잘렸다). 킹 오브 도쿄 1장은 전체 구성물 소개 사진으로 플레이 중인 세 장 시장이 없었다. 오질문은 임시까지 1/4장(25%)으로 8회차의 20% 기준에 닿았다. 최종 저장에 실제로 남은 판 0개 장면은 사그라다뿐이고 오질문 0/1장이다. 두 분모를 함께 남긴다.

6~8회차 개발 사진 8장의 봉인 구조 문항은 4/24→4/24다. 아줄에서 추가로 맞은 실물은 준비 줄에 있으며, 봉인 문항 세 개는 벽에 있다. 이 차이와 과거 코드네임의 개선을 처음 보는 사진의 합격 근거로 쓰지 않았다.

원자료는 private `goal-ninth/archive-{baseline,candidate}`, `replay-untapped/final`, `corners-source`, `dev-eight-before.json`, `dev-eight-after.json`에 있다. 변경 위치 전수 대조는 [source-judgments.json](/Users/jeonggyuju/KeepBoard-private/goal-ninth/archive-candidate/source-judgments.json), 오차별 분모는 [scored.json](/Users/jeonggyuju/KeepBoard-private/goal-ninth/archive-candidate/scored.json)이다.
