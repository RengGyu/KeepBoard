# 원시 근거와 재현

현재 완료 상태는 [RESULTS](RESULTS.md)의 전체 게이트를 따른다. 원시 사진·세션·캡처·큰 감사 결과·로그·소스 pin은 Git 밖 private에 보존한다. 운영 `.keepboard`와 API 설정은 읽거나 소스에 포함하지 않았다.

## 비교 기준

- private root: `/Users/jeonggyuju/KeepBoard-private/undeclared-recovery-20261117`.
- `audit/before.json`: 실제 bc68514 compact UI에 현재 동결한 선언 metadata를 제공하여 만든 2,107개 기준 결과. 원래 근거 `/Users/jeonggyuju/KeepBoard-private/identity-declarations-20261117/audit/before.json`의 동일 사본.
- `audit/accepted.json`: 복구 전 구현. `audit/accepted-recovery.json`: 현재 복구 후. 각 inputSHA/caseSHA가 동일하다.
- `audit-comparison.json`: 지표마다 악화/개선 사례 ID·고유 게임 목록과 수. 직전 개선 사례가 빠지지 않았는지도 별도 검사한다.
- `before-origin.json`: 직전 미커밋 최종23소스 pin 일치 확인 후22화면을 기준으로 재사용했다는 기록. `before/`의 원시값·캡처와 `after/`의 실제 재측정·캡처를 보존한다.
- `ui-comparison.json`: 직전→현재, bc68514→현재를 구분한22화면 지표의 양방향 수. 전v1.4→후v1.5; 필수5지표의 함수 계산은 동일하며 후자는 별도 emptyFaces에서 보조 원문만 추가 인정한다.
- `metric-fixture-result.json`: 실제 Chrome 24개 검증. `padding-verification.json`:22조건80칩 경계 검사. `comparison.html`: 전후44캡처 비교.

## 회귀·소스

- `fixed-after.json` 9개 및 `saved-displays.json` 3개는 직전 동결 결과와 정확히 같다.
- `correction-steps.json`, `corrections/*-result.json`: 원11세션의 격리 복제본에서22정정·저장·reload. 대상 하나만 변경/타 실물·ID·receipt·evidence 유지/snapshot 추가.
- 첫 루미큐브 landscape 자동화는 데이터 로드 전에 실물 버튼을 찾았다는 오류로 멈췄다. 클릭 전 실패임을 확인하고 private harness에 실제 버튼 대기를 추가해 성공한 portrait를 건너뛰고 나머지만 재개했다. 제품 변경은 없다.
- `original-sessions-verification.json`: 원11기록 불변. `protected.json`: 기존 보호334파일.
- `final-source-pins.json`: 전체 test/build에 사용한25소스·테스트 pin. `verification.json`은 종료 시 동일 SHA와 보호334를 다시 확인한다.
- `full-tests.log`, `full-tests-exit.json`, `build.log`, `build-exit.json`: 최종 전체 게이트. 집중 검사는 `focused-final.log`이며 전체 게이트를 대신하지 않는다.
- `cleanup.json`: root 소유 서버58188·전용Chrome58288 종료 확인. 다른 프로세스는 건드리지 않았다.
- 테스트 브라우저 skip1은 별도 실제 Chrome24검사로 확인했다. 실제 Safari는 미검증이다.

## 명령

```sh
node --import tsx --test tests/compact-identity.test.ts tests/undeclared-identity-regression.test.ts tests/compact-face-audit.test.ts tests/compact-ui-metrics.test.ts
```

```sh
node --import tsx tools/compact-face-audit.ts run /Users/jeonggyuju/KeepBoard-private/undeclared-recovery-20261117/audit NEW_UNUSED_LABEL
```

```sh
npm test
```

```sh
npm run build
```

동일 출력은 덮어쓰지 않으므로 감사 재실행에는 사용하지 않은 label을 쓴다. 감사는 사진을 정책 근거로 사용하지 않는다. 선언 생성 규칙·미선언404종류/116게임은 [앞선 선언 인계](../identity-declarations-20261117/declarations.md)와 [목록](../identity-declarations-20261117/UNDECLARED.md)을 따른다.
