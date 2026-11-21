# 7회차 제품과 후보의 검증

`f66d7d1`은 이름 표시만 반영한 제품 커밋이다. `ad08da1`은 방향 추론 후보, `4d28b65`는 두 변경을 합친 검증용 커밋이다. 전체 시험과 프로덕션 빌드는 해당 커밋을 별도의 Git 작업 디렉터리에 복원해 실행했다. 사용 중인 4317 서버의 제공 파일은 교체하지 않았다.

## 전체 테스트와 빌드

| 대상 | 전체 시험 | 실패·취소·건너뜀 | 빌드 | 원장 |
|---|---:|---:|---|---|
| `f66d7d1` | 1,943/1,943 | 0·0·0 | 통과 | private `resume/ui-gates/{npm-test,npm-build}.log` |
| `ad08da1` | 1,954/1,954 | 0·0·0 | 통과 | private `resume/gates/{npm-test,npm-build}.log` |
| `4d28b65` | 1,954/1,954 | 0·0·0 | 통과 | private `resume/combined-gates/{npm-test,npm-build}.log` |

제품 `f66d7d1` 전체 테스트는 12.352 GiB에서 시작해 16분 36초 뒤 12.147 GiB에서 종료했다. 세 실행의 개별 로그 SHA 검산은 private `resume/closing-proof.json`(SHA-256 `8596b9595c83b7c3424112b1d4190a1bc7d0d284fe461bc15c0c1ef3a4f901cb`)이다. 전체 테스트에서 중간·최종 실패는 0건이었다. 초기 격리 빌드와 브라우저 탐색기 오류는 아래에 기록했다.

## 공통 경로

감독은 아래 검사를 결합 후보 `4d28b65`와 실제 제품 `f66d7d1`에서 각각 실행해 같은 결과를 확인했다. 유료 판독은 두 게임의 독립 사진 실험에서만 발생했다. 120팩 저장 버튼 검사는 합성 사진으로 전송 직전에 가로챘다. 120/120팩에서 저장 1건·판독 작업 1건, 단지 판독을 요청했다는 결과다. 7팩에 등록 구조 기본 모드, 그 외에는 기존 모드가 쓰였다. 화면 정정→저장→새로고침→재개는 34/34조건(기존 사진 17장), 원래 실물 ID·receipt·사진을 유지했다. 고정 저장본은 아줄 25, 사그라다 15, 하나비 5, 코드네임 25칸, 루미큐브 17묶음·58타일, 마치코로 40실물, 젝스님트 4줄이었다(각 1개 저장 사례). 이 수치에는 새 판독이 없다.

| 원장 | SHA-256 |
|---|---|
| private `resume/combined-gates/save-120/verified.json` | `1c17f8b16178996067fa5211826db24d8fdbd023e578af0f7957827cc59d34e8` |
| private `resume/combined-gates/correction/corrections/results.json` | `66d10c4422a06ec76a3e58e27e7fcbe8d6bc41e935e4220ff65fbe50dbd2483a` |
| private `resume/combined-gates/fixed/fixed-after.json` | `631331ac2679efd0f3b0e21d6632489c6bcad7facfc355412123d0b2bd09349a` |
| private `resume/combined-gates/fixed/saved-displays.json` | `4b101f206f16d89b7612703147d9e371e697c653f06cad63d2bf6495e94375c2` |
| private `resume/combined-gates/compact-comparison.json` | `3b02b9da33d2a9a88c341849481fe66855cb39baae8d47a8b9088142448e26fc` |

제품 커밋의 별도 원장과 동일성 검산 SHA는 private `resume/release-fixed-proof.json`, SHA-256 `56020b4cad3b1de62283c7c9deb65a570a48d8209dd805c3d1bfee48f23e3e17`이다. 제품판 120팩 저장, 34조건 재개, 7게임 고정 회귀 및 합성 감사 원장이 각각 아래 표에 있다.

| 제품 원장 (private `resume/ui-gates/` 아래) | SHA-256 |
|---|---|
| `save-120/results.json` | `7d3515eae49c9fdf2ba5aca8fef6344ebad0f3c39e56596856a9829b3cbb2a9e` |
| `save-120/verified.json` | `1c17f8b16178996067fa5211826db24d8fdbd023e578af0f7957827cc59d34e8` |
| `correction/corrections/results.json` | `f5d8894598d986ddc3f5a833b78932078c84975361bf712f82b314628e21f9f8` |
| `compact-comparison.json` | `3b02b9da33d2a9a88c341849481fe66855cb39baae8d47a8b9088142448e26fc` |
| `fixed/fixed-after.json` | `631331ac2679efd0f3b0e21d6632489c6bcad7facfc355412123d0b2bd09349a` |
| `fixed/saved-displays.json` | `4b101f206f16d89b7612703147d9e371e697c653f06cad63d2bf6495e94375c2` |

## 합성 compact-face 감사

같은 117계약·2,109개 합성 사례(독립 사진 0장). 6회차 최종 제품의 같은 입력 결과와 결합 후보를 비교했다. 개선·악화는 각각 사례/게임이다.

| 지표 | 전→후 | 개선 | 악화 |
|---|---:|---:|---:|
| knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| knownButEmpty | 0→0 | 0/0 | 0/0 |
| nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| backAsUnknown | 0→0 | 0/0 | 0/0 |
| declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |

## 중간 실행 기록

첫 UI 격리본의 Vite 빌드는 잘못 연결한 public 디렉터리(ENOTDIR), 후보만 복사한 별도 디렉터리의 TypeScript 검사는 누락된 tracked 파일 workflows/analyze.ts(TS2307) 때문에 각각 실패했다. 해당 커밋의 디렉터리와 파일을 복원한 뒤 같은 검사를 통과했다. 카드 이동 첫 검사용 탐색기는 자산이 준비되기 전에 스크롤 대상을 찾다가 중단됐다. 같은 카드를 실제로 움직일 수 있는 상자에서 다시 확인해 Chrome과 WebKit 양쪽에서 원래 이름과 번호의 왕복을 통과했다. 일부 대량 작업은 시작 전 10 GiB 미만이어서 실행을 보류했고, 가용 공간을 확인한 뒤 재개했다. 전후 가용량은 private `resume/space.jsonl`에 있다.

6회차 전체 시험 중 격리 자료 누락 1건과 공간 소진 시점 2건은 그 회차에서 해결됐다. [6회차 원장](../goal-sixth/GATES.md)
