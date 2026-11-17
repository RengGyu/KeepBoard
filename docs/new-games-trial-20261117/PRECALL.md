# 호출 전 봉인

이 문서와 seal-manifest.json은 앱 결과를 보기 전에 작성했다. 원사진·사진별 봉인 JSON은 KeepBoard-private/new-games-trial-20261117에만 있다. 사진 SHA와 메모 SHA를 고정하며 결과를 보고 교체·추가·메모 수정을 하지 않는다.

| 사진 | 유형·장변 | 구조 확인 3개 | 값 확인 5개 |
|---|---|---|---|
| ttr-clean | clean-overhead / 1800px | main-map-count=1; vancouver-calgary-chain-count=3; chicago-pittsburgh-parallel-chains=2 | vancouver-calgary-trains=yellow; calgary-helena-trains=yellow; toronto-montreal-trains=red; charleston-miami-trains=green; denver-kansas-city-trains=black |
| ttr-occluded | oblique-hand-occlusion / 1500px | main-map-count=1; separate-face-up-train-cards-below-board=2; draw-stack-above-board=1 | lower-left-face-up-card=green; lower-right-face-up-card=yellow; near-san-francisco-chain=black; left-arc-claimed-trains=yellow; back-top-claimed-trains=black |
| wings-clean | clean-overhead-setup / 1560px | player-mat-count=4; market-face-up-card-count=3; birdfeeder-count=1 | left-market-bird-name=Great Horned Owl; middle-market-bird-name=American Avocet; right-market-bird-name=Barred Owl; top-player-cubes=red; right-player-cubes=yellow |
| wings-occluded | overhead-real-play-hand-occlusion / 3572px | visible-player-mat-count=3; market-face-up-card-count=3; upper-left-forest-card-count=2 | upper-left-forest-right-bird-name=House Wren; upper-left-forest-left-bird-name=American Goldfinch; upper-left-action-cubes=green; lower-action-cubes=yellow; right-action-cube=blue |
| king-clean | near-overhead-clear / 3087px | kingdom-cell-bounding-extent=7x7; castle-count=1; loose-pink-king-count=2 | top-grass-house-crowns=2; second-row-grass-house-crowns=1; third-row-forest-house-crowns=1; left-bottom-wheat-windmill-crowns=1; right-water-house-crowns=1 |
| king-oblique | oblique-castle-occlusion / 2048px | foreground-castle-count=1; bottom-row-cell-count=5; leftmost-water-domino-cell-count=2 | bottom-right-forest-crowns=2; topmost-mine-crowns=3; upper-brown-crowns=2; left-yellow-windmill-crowns=1; bottom-middle-water-crowns=0 |

자료는 공개 리뷰·플레이 사진 갤러리에서 선정했다. 출처 URL과 라이선스 미확인 메모는 seal-manifest.json에 기록했다. 킹도미노 clean 사진은 빈 모서리가 있는7×7 변형 플레이이며, 5×5라고 미리 가정하거나 완성49칸으로 채점하지 않는다. 윙스팬 clean은 카드3장/개인판4개가 준비된 setup 사진이다. 가림 사진은 실제 손이 보이는 플레이 사진이다.

미독 표본 seed=2026111703, 사진 순서대로+index. 원 정정 전 결과의 visible-property 미독 tuple(assertionId,pieceId,propertyId)을 정렬한 뒤 Python Random(seed+index).sample로 중복 없이5개를 뽑는다. 미독이5개 미만이면 실제 수만 보고한다.

무료 선행 게이트: 세 게임 선언·printedName 보조 라벨 생략·bc68514 악화0 감사·커밋 완료 전에는 유료0. 기본 모델·강도를 그대로 쓰되 자동 재시도0, 사진당1회/총6회. 재실행·6회 초과는 사용자 재승인 대상이다.

호출 후 프롬프트·표시·프로필·선언은 고정한다. 사용을 막는 저장 실패·크래시·데이터 손실만 별도 커밋 예외이며 재판독하지 않는다.
