# 화면 지표 전후

기준 `a6ba62d`, 동일 v1.9 함수. 기존22 + 새12가 요청 범위이며 이전 봉인 Calico1은 별도다. 사례는 화면 조건이며 게임 수는 중복을 뺐다. 순증감으로 악화를 상쇄하지 않는다. 빈 면적은 면적 가중, 첫 화면 내용은 세로 합집합, 핵심 노출은 고정 정답의 실제 표시 후보다. 페이지 높이 감소와 말줄임 감소는 해당 방향으로만 표시하며 의미 정보 증가를 뜻하지 않는다.

## 기존22조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 일반 잘림·자체/고정 | 204 → 0 | 0/0 | 22/11 |
| 고정+이동판 일부 노출 포함 | 236 → 35 | 4/3 | 18/10 |
| 이동판 일부 노출·전체 배치 | 33 → 35 | 4/3 | 3/3 |
| 이동판 일부 노출·첫 화면 | 12 → 20 | 2/2 | 0/0 |
| 의도한 말줄임 | 23 → 21 | 0/0 | 2/1 |
| 중첩 스크롤 잘림·접근 가능 | 1366 → 1299 | 0/0 | 8/5 |
| 행동 요구 | 116 → 116 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 0 → 0 | 0/0 | 0/0 |
| 칩 반복 | 60 → 60 | 0/0 | 0/0 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 개수 | 124 → 124 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 1253.1 → 1254.5 | 20/10 | 1/1 |
| 핵심 정보 노출 | 5/12 (41.7%) → 8/12 (66.7%) | 0/0 | 2/1 |
| 첫 화면 내용 비율 평균 | 23.1% → 14.8% | 15/9 | 0/0 |
| 빈 카드 면적 비율 | 80.3% → 68.5% | 0/0 | 19/10 |
| 첫 화면 빈 카드 면적 비율 | 78.8% → 66.8% | 0/0 | 15/9 |
| 테두리 최대 겹 | 2 → 2 | 0/0 | 0/0 |

## 새12조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 일반 잘림·자체/고정 | 166 → 0 | 0/0 | 12/3 |
| 고정+이동판 일부 노출 포함 | 214 → 58 | 4/1 | 8/2 |
| 이동판 일부 노출·전체 배치 | 48 → 58 | 4/1 | 0/0 |
| 이동판 일부 노출·첫 화면 | 48 → 58 | 4/1 | 0/0 |
| 의도한 말줄임 | 10 → 2 | 0/0 | 2/1 |
| 중첩 스크롤 잘림·접근 가능 | 982 → 924 | 0/0 | 12/3 |
| 행동 요구 | 0 → 0 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 4 → 4 | 0/0 | 0/0 |
| 칩 반복 | 6 → 6 | 0/0 | 0/0 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 개수 | 10 → 10 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 1189.7 → 1193.0 | 12/3 | 0/0 |
| 핵심 정보 노출 | 34/54 (63.0%) → 34/54 (63.0%) | 0/0 | 0/0 |
| 첫 화면 내용 비율 평균 | 53.9% → 41.9% | 12/3 | 0/0 |
| 빈 카드 면적 비율 | 87.2% → 71.5% | 0/0 | 12/3 |
| 첫 화면 빈 카드 면적 비율 | 87.2% → 71.5% | 0/0 | 12/3 |
| 테두리 최대 겹 | 1 → 1 | 0/0 | 0/0 |

## 이전 봉인 추가1조건

| 지표 | 전 → 후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---:|---:|---:|
| 일반 잘림·자체/고정 | 5 → 0 | 0/0 | 1/1 |
| 고정+이동판 일부 노출 포함 | 5 → 0 | 0/0 | 1/1 |
| 이동판 일부 노출·전체 배치 | 0 → 0 | 0/0 | 0/0 |
| 이동판 일부 노출·첫 화면 | 0 → 0 | 0/0 | 0/0 |
| 의도한 말줄임 | 6 → 6 | 0/0 | 0/0 |
| 중첩 스크롤 잘림·접근 가능 | 1 → 1 | 0/0 | 0/0 |
| 행동 요구 | 0 → 0 | 0/0 | 0/0 |
| 단어 중간 끊김 | 0 → 0 | 0/0 | 0/0 |
| 종류값 제목 | 0 → 0 | 0/0 | 0/0 |
| 질문형 상태 | 0 → 0 | 0/0 | 0/0 |
| 칩 반복 | 43 → 43 | 0/0 | 0/0 |
| 비해당 미확인 | 0 → 0 | 0/0 | 0/0 |
| 빈 면 개수 | 0 → 0 | 0/0 | 0/0 |
| 페이지 높이 평균 px | 2672.0 → 2675.0 | 1/1 | 0/0 |
| 핵심 정보 노출 | 3/3 (100.0%) → 3/3 (100.0%) | 0/0 | 0/0 |
| 첫 화면 내용 비율 평균 | 57.7% → 27.8% | 1/1 | 0/0 |
| 빈 카드 면적 비율 | 82.9% → 65.9% | 0/0 | 1/1 |
| 첫 화면 빈 카드 면적 비율 | 76.1% → 54.4% | 0/0 | 1/1 |
| 테두리 최대 겹 | 1 → 1 | 0/0 | 0/0 |

의도한 말줄임은 CSS 선언이 있다는 이유로 세지 않고 실제 Range/scroll 손실이 있을 때만 별도 집계한다. 한 요소에 별도의 세로 잘림이 있으면 일반 잘림에도 남긴다. 중첩 스크롤은 전부 화면 밖인 글자와 일부만 보이는 글자를 나눴다. 일부 노출은 final paintCandidateRects가 하나 이상 남은 reachableScrollClipping 요소이며 첫 화면 교차도 별도 센다. 고정+이동판 행은 요소 합집합이다. 따라서 자체/고정 잘림0을 전체 이동판 경계 잘림0으로 표현하지 않는다. 사진 단위 재촬영 안내도 따로 기록했다. 기존 루미큐브의 실물 고치기 aria 버튼116은 전후 같은 행동 요구로 남는다.

## 새6사진 — 두 엔진

| 사진 | 엔진 | 일반 잘림 전→후 | 말줄임 전→후 | 빈 카드 비율 전→후 | 첫 화면 내용 전→후 | 핵심 노출 전→후 |
|---|---|---:|---:|---:|---:|---:|
| ttr-clean | Chrome | 1→0 | 0→0 | 85.4%→81.7% | 52.7%→48.3% | 3/5→3/5 |
| ttr-clean | WebKit | 1→0 | 0→0 | 85.4%→81.8% | 52.7%→48.3% | 3/5→3/5 |
| ttr-occluded | Chrome | 1→0 | 0→0 | 85.0%→81.2% | 52.7%→48.3% | 1/5→1/5 |
| ttr-occluded | WebKit | 1→0 | 0→0 | 85.0%→81.3% | 52.7%→48.3% | 1/5→1/5 |
| wings-clean | Chrome | 93→0 | 0→0 | 88.0%→76.9% | 54.6%→31.3% | 2/4→2/4 |
| wings-clean | WebKit | 47→0 | 0→0 | 88.0%→77.0% | 54.6%→31.3% | 2/4→2/4 |
| wings-occluded | Chrome | 9→0 | 5→1 | 92.8%→87.4% | 54.6%→37.9% | 4/4→4/4 |
| wings-occluded | WebKit | 9→0 | 5→1 | 92.9%→87.5% | 54.6%→37.9% | 4/4→4/4 |
| king-clean | Chrome | 1→0 | 0→0 | 85.2%→63.2% | 54.5%→43.2% | 3/5→3/5 |
| king-clean | WebKit | 1→0 | 0→0 | 85.3%→63.2% | 54.5%→43.2% | 3/5→3/5 |
| king-oblique | Chrome | 1→0 | 0→0 | 85.2%→53.2% | 54.5%→42.4% | 4/4→4/4 |
| king-oblique | WebKit | 1→0 | 0→0 | 85.3%→53.3% | 54.5%→42.4% | 4/4→4/4 |

## 사진별 대표 캡처

사진과 캡처는 Git 밖에만 보존한다. 각 링크는 같은 원사진·엔진·방향의 첫 화면이며 같은 폴더에 두 번째 화면도 있다. 구형11사진은 Chrome portrait/landscape, 새6은 Chrome/WebKit portrait다.

| 사진 | 전 | 후 | 다른 방향/엔진 후 |
|---|---|---|---|
| final-pool-01 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-01-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-01-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-01-Chrome-844-screen1.jpg) |
| final-pool-02 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-02-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-02-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-02-Chrome-844-screen1.jpg) |
| final-pool-04 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-04-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-04-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-04-Chrome-844-screen1.jpg) |
| final-pool-05 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-05-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-05-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-05-Chrome-844-screen1.jpg) |
| final-pool-06 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-06-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-06-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-06-Chrome-844-screen1.jpg) |
| final-pool-07 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-07-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-07-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-07-Chrome-844-screen1.jpg) |
| final-pool-08 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-08-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-08-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-08-Chrome-844-screen1.jpg) |
| final-pool-10 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/final-pool-10-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-10-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/final-pool-10-Chrome-844-screen1.jpg) |
| mechanism | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/mechanism-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/mechanism-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/mechanism-Chrome-844-screen1.jpg) |
| holdout-1 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/holdout-1-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/holdout-1-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/holdout-1-Chrome-844-screen1.jpg) |
| holdout-3 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/holdout-3-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/holdout-3-Chrome-390-screen1.jpg) | [Chrome 844](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/holdout-3-Chrome-844-screen1.jpg) |
| ttr-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/ttr-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/ttr-clean-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/ttr-clean-WebKit-390-screen1.jpg) |
| ttr-occluded | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/ttr-occluded-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/ttr-occluded-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/ttr-occluded-WebKit-390-screen1.jpg) |
| wings-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/wings-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/wings-clean-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/wings-clean-WebKit-390-screen1.jpg) |
| wings-occluded | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/wings-occluded-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/wings-occluded-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/wings-occluded-WebKit-390-screen1.jpg) |
| king-clean | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/king-clean-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/king-clean-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/king-clean-WebKit-390-screen1.jpg) |
| king-oblique | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/king-oblique-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/king-oblique-Chrome-390-screen1.jpg) | [WebKit 390](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/king-oblique-WebKit-390-screen1.jpg) |
| holdout-5 | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/before-v19/captures/holdout-5-Chrome-390-screen1.jpg) | [첫 화면](/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/after-v19/captures/holdout-5-Chrome-390-screen1.jpg) | 해당 없음 |

전후 같은 정답 분모·원응답을 사용했다. 이전6응답은 개발용이며 보지 않은 사진의 정확도나120종 일반화 성과를 뜻하지 않는다. 색 데이터가 없거나 exact literal이 맞지 않는 부분은 원문을 유지한다. 표의 첫 화면 내용 감소와 말줄임 잔존은 빈 면적 개선과 따로 판단한다. 상세 원시 경로·SHA와 native glyph/픽셀 한계는 [MEASUREMENT.md](MEASUREMENT.md)를 따른다.
