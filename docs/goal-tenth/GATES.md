# 제품과 고정 후보 검증

감독이 각각 지정한 커밋의 격리 사본에서 전체 npm test와 npm run build를 직접 실행했다. 두 사본의 추적 파일은 실행 뒤에도 해당 커밋과 같았다.

| 대상 | 전체 테스트 통과 | 실패 / 취소 / 건너뜀 | 빌드 | 원로그 |
|---|---:|---:|---|---|
| 제품 101bec3 | 1,961/1,961 | 0 / 0 / 0 | 통과 | [테스트](/Users/jeonggyuju/KeepBoard-private/goal-tenth/product-gates/npm-test.log) · [빌드](/Users/jeonggyuju/KeepBoard-private/goal-tenth/product-gates/npm-build.log) |
| 질문 후보 137c1ea | 1,984/1,984 | 0 / 0 / 0 | 통과 | [테스트](/Users/jeonggyuju/KeepBoard-private/goal-tenth/candidate-gates/npm-test.log) · [빌드](/Users/jeonggyuju/KeepBoard-private/goal-tenth/candidate-gates/npm-build.log) |

두 빌드는 모두 500kB를 넘는 청크에 대한 Vite 경고와 함께 성공했다. 전체 테스트의 중간 실패는 양쪽 모두 0건이다. 테스트 수는 코드 검사 단위이며 독립 사진 수에 포함하지 않았다.

## 중간에 바로잡은 실행 오류

- 최초 재생에서 좌표 목록 대신 SHA와 경로만 담은 9회차 색인을 넘겨, 사진을 처리하기 전에 중단됐다. 작업자의 최초 계측도 모서리 봉인 파일의 템플릿 대응을 찾지 못했다. 9회차가 사용한 영역별 좌표 목록을 적용해 같은 질문과 결과를 바이트 단위로 재현했다.
- 교차 검사 첫 실행은 수락 결과 객체 전체를 주소 문자열과 직접 비교해 두 수락 중 첫 행에서 중단됐다. 객체의 address 필드를 비교해 아줄 63행(1장)·보류 217행(3장)을 모두 검산했다. 제품 처리와 점수에는 변화가 없다.
- 인증에서 모델 목록 조회가 HTTP 401로 끝났다(사진 0장). 새 사진을 보내거나 재시도한 횟수는 0회다.

## 근거와 재현

제품과 후보의 소스·이전 원자료는 검증 입력으로만 사용했다. 감독이 보존 131응답(67장) 재생, 후보 결정 함수 추적, 독립 4점 방정식 계산, 원사진과 상자·코너 확대 대조를 직접 수행했다. 실행 상태에서 gpt-6.1-sol/high를 확인한 wire는 후보 계산의 추적기를, capture는 원사진의 타일·인쇄 위치 대조를 맡았다. 새 사진의 블라인드 채점은 미실행이다. [작업자 설정](/Users/jeonggyuju/KeepBoard-private/goal-tenth/routing.json) · [감독의 교차 계산](/Users/jeonggyuju/KeepBoard-private/goal-tenth/crosscheck.json)

대량 작업 전후마다 디스크를 확인했다. 감독 원장의 최소 여유는 21.73GiB, 중간 산출물 정리 직후는 22.97GiB다. 이번 회차의 임시 브라우저 프로필·빌드 산출물·중복 캡처는 파일별 SHA 기록 후 정리했다. [디스크 원장](/Users/jeonggyuju/KeepBoard-private/goal-tenth/space.jsonl) · [로그·계산 결과 SHA](/Users/jeonggyuju/KeepBoard-private/goal-tenth/gates.json)

검증 원장 SHA-256 `9afdeeb94c318e4accf768b27d214f01611a58b49ce8ea4f6b6cef8192a89e27`.
