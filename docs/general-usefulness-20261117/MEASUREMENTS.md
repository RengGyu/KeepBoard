# 화면 지표 전후 — 최종 v1.7

기준 `3c56605`, 동일35조건. 기존22 + 새12가 요청 범위이며 이전 봉인 Calico1조건을 추가했다. ‘사례’는 화면 조건, ‘게임’은 중복을 뺀 게임 수다. 위아래 증감을 서로 상쇄하지 않는다. 페이지 높이는 낮아짐을 개선 방향으로 적지만, 정보량의 개선을 대신하지 않는다. 핵심 노출의 합계에는 방향·엔진별 반복 사실이 있으므로 인식 정확도로 읽지 않는다.

## 기존22조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 행동 요구 | 116 → 116 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 0 → 0 | 0/0 | 0/0 |
| 칩 반복 | 60 → 60 | 0/0 | 0/0 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 값 넘침 | 0 → 0 | 0/0 | 0/0 |
| 이름 넘침 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 | 124 → 124 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 1305.3 → 1253.1 | 0/0 | 19/10 |
| 핵심 정보 노출 | 0/12 (0.0%) → 5/12 (41.7%) | 0/0 | 2/1 |
| 첫 화면 내용 비율 평균 | 15.2% → 23.1% | 1/1 | 15/10 |
| 테두리 최대 겹 | 6 → 2 | 0/0 | 21/11 |

## 새12조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 행동 요구 | 0 → 0 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 4 → 4 | 0/0 | 0/0 |
| 칩 반복 | 18 → 6 | 0/0 | 4/1 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 값 넘침 | 0 → 0 | 0/0 | 0/0 |
| 이름 넘침 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 | 10 → 10 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 1275.7 → 1189.7 | 0/0 | 12/3 |
| 핵심 정보 노출 | 18/54 (33.3%) → 34/54 (63.0%) | 0/0 | 10/3 |
| 첫 화면 내용 비율 평균 | 31.3% → 53.9% | 0/0 | 12/3 |
| 테두리 최대 겹 | 6 → 1 | 0/0 | 12/3 |

## 이전 봉인 Calico 추가1조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 행동 요구 | 0 → 0 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 0 → 0 | 0/0 | 0/0 |
| 칩 반복 | 43 → 43 | 0/0 | 0/0 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 값 넘침 | 0 → 0 | 0/0 | 0/0 |
| 이름 넘침 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 | 0 → 0 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 2766.0 → 2672.0 | 0/0 | 1/1 |
| 핵심 정보 노출 | 3/3 (100.0%) → 3/3 (100.0%) | 0/0 | 0/0 |
| 첫 화면 내용 비율 평균 | 53.1% → 57.7% | 0/0 | 1/1 |
| 테두리 최대 겹 | 6 → 1 | 0/0 | 1/1 |

행동 요구116은 기존 Rummikub 실물58개의 “타일 고치기” aria 버튼이 두 방향에서 집계된 값이며 전후 동일하다. 새12조건은0이다. 사진 단위 재촬영 안내와 그 버튼은 일반 행동 요구에서 제외하며 원시 데이터에 따로 보존했다.

**남은 차이:** Lost Cities portrait의 첫 화면 내용 비율은14.6%→10.9%로 악화1사례/1게임이다. 공통 압축 간격 조정 후의 실제 실물 세로 합집합 감소이며 숨기거나 다른 개선으로 상쇄하지 않았다. 알려진 값 무표시 감사·봉인 핵심 노출의 악화는 없다. 새 사진의 질문형 상태4, 빈 면10(두 엔진 합계)는 남는다. Chrome/WebKit의 최종 새 사진 핵심 노출·내용 비율·고정 화면 지표는 같다. Wingspan 가림 사진의 칩 반복은 최종1/1이며, 중간 실행의0/1 변동도 원시 자료에 보존했다.

## 새6사진 — 두 엔진의 전후

| 사진 | Chrome 내용 비율 | WebKit 내용 비율 | Chrome 핵심 노출 | WebKit 핵심 노출 | 후 칩 반복 C/W | 후 빈 면 C/W |
|---|---:|---:|---:|---:|---:|---:|
| ttr-clean | 34.0% → 52.7% | 34.0% → 52.7% | 3/5 → 3/5 | 3/5 → 3/5 | 0/0 | 0/0 |
| ttr-occluded | 34.0% → 52.7% | 34.0% → 52.7% | 0/5 → 1/5 | 0/5 → 1/5 | 0/0 | 1/1 |
| wings-clean | 27.8% → 54.6% | 27.8% → 54.6% | 0/4 → 2/4 | 0/4 → 2/4 | 2/2 | 0/0 |
| wings-occluded | 33.5% → 54.6% | 33.5% → 54.6% | 2/4 → 4/4 | 2/4 → 4/4 | 1/1 | 4/4 |
| king-clean | 29.2% → 54.5% | 29.2% → 54.5% | 1/5 → 3/5 | 1/5 → 3/5 | 0/0 | 0/0 |
| king-oblique | 29.2% → 54.5% | 29.2% → 54.5% | 3/4 → 4/4 | 3/4 → 4/4 | 0/0 | 0/0 |

## 캡처

사진 저작권/원자료 원칙에 따라 캡처는 Git 밖의 지정 private 경로에만 둔다. 각 링크는 최종 첫 화면이며 같은 폴더에 `screen2`와 수정 전 캡처가 있다.

| 사진 | Chrome | WebKit |
|---|---|---|
| ttr-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/ttr-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/ttr-clean-WebKit-390-screen1.jpg) |
| ttr-occluded | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/ttr-occluded-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/ttr-occluded-WebKit-390-screen1.jpg) |
| wings-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/wings-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/wings-clean-WebKit-390-screen1.jpg) |
| wings-occluded | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/wings-occluded-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/wings-occluded-WebKit-390-screen1.jpg) |
| king-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/king-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/king-clean-WebKit-390-screen1.jpg) |
| king-oblique | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/king-oblique-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/general-usefulness-20261117/after-final-v17/captures/king-oblique-WebKit-390-screen1.jpg) |

## 이전 홀드아웃 봉인값

| 사진 / Chrome390×844 | 맞게 읽은 고정 분모 | 노출 전 → 후 | 내용 비율 전 → 후 |
|---|---:|---:|---:|
| holdout-1 | 2 | 0 → 0 | 11.4% → 11.4% |
| holdout-3 | 4 | 0 → 2 | 48.1% → 59.6% |
| holdout-5 | 3 | 3 → 3 | 53.1% → 57.7% |

이 세 사진의 핵심 노출 합계는3/9→5/9다. 새6사진은 엔진당9/27→17/27이며 분모의 정답은 이번 UI 변경으로 재채점하지 않았다. 원시 자료와 정의·색 필드 보정·측정 한계는 [MEASUREMENT.md](MEASUREMENT.md)를 따른다.
