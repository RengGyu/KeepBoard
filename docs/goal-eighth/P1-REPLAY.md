# P1 칸 용량 전수 재생

기존 원장 127건과 7회차 새 사진 2장의 low·high 4건을 합쳐 원응답 131건, 독립 사진 67장을 재생했다. 이 중 배치가 바뀐 것은 스페이스 베이스 사진 2장의 응답 2건이었다. 과용량 칸을 주장한 실물 27개를 보류했다. 감독이 원사진과 27개 모두 대조했을 때 원래 틀림 26개, 원래 맞음 1개, 판정 불가 0개였다.

| 사진 | 보류한 실물 | 원래 틀림 | 원래 맞음 | 판정 불가 |
|---|---:|---:|---:|---:|
| 7회차 5654284 | 3 | 3 | 0 | 0 |
| 이전 사진 4044772 | 24 | 23 | 1 | 0 |

7회차 사진의 원래 수락 9개 중 맞던 6개를 유지했다. 다른 사진의 섹터 2에서는 뒤에 끼운 카드의 방향이 null이었다. 선언으로 두 카드 중 하나를 배제할 수 없어 앞 정박함도 보류했다.

| 원사진 SHA 앞자리 | 관측 | 이전 영역 | 원사진 판정 |
|---|---|---|---|
| 8c0c8d1265b6 | item-2 | sector-2 | 맞음 |
| 8c0c8d1265b6 | item-13 | sector-1 | 틀림 |
| 8c0c8d1265b6 | item-14 | sector-1 | 틀림 |
| 8c0c8d1265b6 | item-15 | sector-2 | 틀림 |
| 8c0c8d1265b6 | item-16 | sector-2 | 틀림 |
| 8c0c8d1265b6 | item-17 | sector-3 | 틀림 |
| 8c0c8d1265b6 | item-18 | sector-4 | 틀림 |
| 8c0c8d1265b6 | item-19 | sector-4 | 틀림 |
| 8c0c8d1265b6 | item-20 | sector-5 | 틀림 |
| 8c0c8d1265b6 | item-21 | sector-6 | 틀림 |
| 8c0c8d1265b6 | item-22 | sector-6 | 틀림 |
| 8c0c8d1265b6 | item-23 | sector-7 | 틀림 |
| 8c0c8d1265b6 | item-24 | sector-7 | 틀림 |
| 8c0c8d1265b6 | item-25 | sector-8 | 틀림 |
| 8c0c8d1265b6 | item-26 | sector-8 | 틀림 |
| 8c0c8d1265b6 | item-27 | sector-8 | 틀림 |
| 8c0c8d1265b6 | item-28 | sector-9 | 틀림 |
| 8c0c8d1265b6 | item-29 | sector-10 | 틀림 |
| 8c0c8d1265b6 | item-30 | sector-10 | 틀림 |
| 8c0c8d1265b6 | item-31 | sector-10 | 틀림 |
| 8c0c8d1265b6 | item-32 | sector-11 | 틀림 |
| 8c0c8d1265b6 | item-33 | sector-11 | 틀림 |
| 8c0c8d1265b6 | item-34 | sector-11 | 틀림 |
| 8c0c8d1265b6 | item-35 | sector-12 | 틀림 |
| aa6ac27fa07c | item-11 | sector-1 | 틀림 |
| aa6ac27fa07c | item-12 | sector-3 | 틀림 |
| aa6ac27fa07c | item-13 | sector-4 | 틀림 |

같은 제품 두 번의 대조에서 수락 항목 8,325개 모두 같았다. 후보에서는 8,271개가 같고 54개가 달라졌다. 한 실물에서 배치와 저장 투영을 각각 세어 27개 실물이 54개 수락 항목에 해당한다. 기존 실행기의 사유명 집계에서는 이 중 50개를 ‘capacity-exceeded 이외’로 분류한다. 감독이 거부 사유와 독립적으로 변경 전 원래 주장 수와 팩 정원을 대조한 결과 54개 모두 이미 과용량이던 15개 칸에 속했다. 과용량 칸 밖 수락 변경 0, 미대조 0이다.

원자료는 private `goal-eighth/replay/supervisor-current-01`(manifest SHA `846fb7a7d45b0137345ace21acf40ad32b79693efaa164839cb27974d6e9beea`), `replay/original-demand-supervisor-01`(manifest SHA `f27e466b1994c0678ed3a88f519b85687cd6b1c30ddff9f424b33ed81e01f6d3`), `p1-final-visual`, `p1-visual-verdicts.json`이다. 원사진 67장에 대한 최초 byte SHA도 재검산했다.
