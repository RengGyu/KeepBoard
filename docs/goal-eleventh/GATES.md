# 전체 테스트·빌드와 실행 근거

감독이 제품과 검증 후보의 커밋별 체크아웃에서 전체 npm test와 npm run build를 실행했다. 테스트 수는 검사 단위여서 사진 수와 합산하지 않는다.

| 대상 | 전체 통과 | 실패 / 취소 / 건너뜀 | 빌드 | 원자료 |
|---|---:|---:|---|---|
| product 101bec3 | 1,961/1,961 | 0 / 0 / 0 | 성공 | [전체 테스트](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/product-gates/npm-test.log) · [빌드](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/product-gates/npm-build.log) |
| candidate 2adc604 | 2,000/2,000 | 0 / 0 / 0 | 성공 | [전체 테스트](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-gates/npm-test.log) · [빌드](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-gates/npm-build.log) |

두 빌드는 크기가 큰 청크에 대한 Vite 경고를 냈다. 후보 첫 전체 테스트는 1,999/2,000으로 1건 실패했다. HTTP 통합 시험이 철회한 여백 단독 사유를 계속 요구했다. 실제 fallback 결과의 사유 필드 부재와 정확한 벽 r1c1, 준비 다섯째 줄 r1c3, 바닥 r1c7을 모두 단언하도록 고쳤다. 제품 코드 변경 없이 해당 시험과 전체 시험을 재실행했다. [첫 실패 전체 로그](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/candidate-gates-initial/npm-test.log) · [세 주소 재검사](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/group-http-recheck.tap) 초기 작업용 타입 검사에서 등록 결과의 상태 타입을 좁히기 전이라 오류가 4개 발생했다. 상태 확인 및 테스트 객체를 수정하고 타입 검사를 다시 통과했다. 첫 Chrome 세로 조작에서는 네 점의 저장이 성공한 뒤 검사기가 페이지 이동 전 HTTP 응답 본문을 확보하지 못해 중단했다. 같은 저장 요청을 복제하지 않고 실제 서버 응답을 보존하는 방식으로 검사했다. 다음 조작에서는 수정 명령 전부터 화면이 등록 완료 상태라 저장 응답보다 검사기의 조회가 빨랐다. 수정 PATCH 완료와 새 GET의 좌표가 실제 보낸 네 점과 정확히 일치하도록 검사기를 고쳤다. 두 과정 모두 후보 코드는 같은 커밋이었다. [타입 검사 전후](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/p1-wire/typecheck-final.log) · [초기 Chrome 실행 원자료](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/question-ui/supervisor/chrome-portrait/failure.json)

대량 작업 직전 기록의 최소 여유는 17.71GiB, 작업 직후 최소는 17.23GiB였다. 복사한 임시 저장소와 중간 결과는 SHA를 남겨 정리했다. [용량 원장](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/space.jsonl) · [전수 재생 용량](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/untapped/disk.jsonl) · [화면 측정 용량](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/screens/disk.jsonl)

## 분담과 감독 재검증

모델 라우팅 원장에서 세 작업자의 실제 gpt-6.1-sol / high를 작업 전에 확인했다. wire는 주소 일치·면적 단독 원안과 보수 규칙 복구용 패치를, capture는 묶음 질문·저장·재개를, photos는 공식 도판 좌표와 브라우저 측정 도구를 맡았다. 사진 전송이 없어 독립 신규 채점은 실시하지 않았다. 감독은 실제 커밋에서 질문에 답하기 전후의 재생, 외부 오차, 원사진 전수 대조, 두 엔진의 실제 4점 조작, 질문 없는 화면 비교와 양쪽 전체 테스트·빌드를 따로 실행했다. [실제 모델 설정](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/routing.json) · [고정 커밋별 로그 SHA](/Users/jeonggyuju/KeepBoard-private/goal-eleventh/gates.json)
