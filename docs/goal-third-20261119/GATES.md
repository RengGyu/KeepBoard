# 전체 테스트와 빌드

최종 제품에서 전체 테스트 첫 실행은 1,915건 중 1건 실패했고, 시험을 수정한 뒤 1,915건 모두 통과했다. 취소와 건너뜀은 0건이다. 중간판에서는 등록 게임 수와 지도·범례 조작 수를 잘못 기대한 시험이 각각 1건 실패했다. 아래 표와 실행 원장에 초기 실패와 수정 후 결과를 함께 기록했다.

관계 통합 첫 빌드에서 고정 JSON 끝에 붙은 패치 헤더를 발견했다. 수정 후 원래 12개 request/body SHA를 다시 검사했다. 초기에 수동 정정의 타입과 읽기 전용 배열에서도 타입 오류를 발견해 고쳤다.

| 검증 대상 | 전체 통과/실패/건너뜀 | 빌드 | 고정 회귀 |
|---|---:|---|---|
| defaults · `eb40dac` | 1875 / 0 / 1 | 0 | 0 / 0 |
| stages · `4822fdd` | 1880 / 0 / 1 | 0 | 0 / 0 |
| relations · `c49102a` | 1888 / 0 / 1 | 0 | 0 / 0 |
| verified-display · `6c3439c` | 1892 / 0 / 1 | 0 | 0 / 0 |
| final · `c797637` | 1905 / 0 / 1 | 0 | 0 / 0 |
| shipping · `ab8308c` | 1909 / 0 / 1 | 0 | 0 / 0 |
| accepted · `2e47b7a` | 1909 / 0 / 1 | 0 | 0 / 0 |
| release · `5f8213e` | 1915 / 0 / 0 | 0 | 0 / 0 |

빌드·고정 회귀의 0은 명령 종료 코드다. 중간 시험의 브라우저 건너뜀은 별도로 실측했다. shipping과 delivery는 같은 소스·시험 스냅샷을 확인한 한 번의 전체 실행이며 이 표에 한 번만 센다.

## relations 첫 실행 실패

- not ok 894 - only registered editions expose the optional physical board reading choice

## final 첫 실행 실패

- not ok 1405 - registered parallel routes paint exact canonical segment polygons with original train paint and source-qualified selection

## shipping 첫 실행 실패

- not ok 1407 - registered parallel routes paint exact canonical segment polygons with original train paint and source-qualified selection

## release 첫 실행 실패

- not ok 1412 - registered parallel routes paint exact canonical segment polygons with original train paint and source-qualified selection

## 계약 감사

고정 계획은 117계약 2,107사례, 확장한 같은 입력 계획은 2,109사례다. 수치는 각 변경 직전·직후의 같은 입력을 비교한다. 악화와 개선은 각각 사례 수/게임 수다.

| 변경 · 계획 | 지표 | 전→후 | 악화 사례/게임 | 개선 사례/게임 |
|---|---|---:|---:|---:|
| defaults · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| defaults · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| defaults · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| defaults · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| defaults · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| defaults · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| defaults · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| stages · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| stages · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| stages · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| stages · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| stages · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| stages · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| stages · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| stages · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| stages · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| stages · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| stages · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| stages · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| stages · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| stages · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| stages · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| stages · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| stages · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| stages · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| relations · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| relations · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| relations · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| relations · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| relations · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| relations · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| relations · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| relations · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| relations · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| relations · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| relations · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| relations · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| relations · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| relations · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| relations · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| relations · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| relations · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| relations · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| verified-display · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| verified-display · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| verified-display · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| verified-display · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| verified-display · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| verified-display · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| final · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| final · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| final · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| final · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| final · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| final · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| final · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| final · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| final · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| final · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| final · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| final · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| final · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| final · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| final · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| final · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| final · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| final · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| shipping · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| shipping · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| shipping · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| shipping · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| shipping · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| shipping · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| accepted · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| accepted · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| accepted · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| accepted · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| accepted · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| accepted · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| release · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| release · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| release · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| release · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| release · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| release · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| release · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| release · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| release · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| release · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| release · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| release · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| release · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| release · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| release · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| release · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| release · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| release · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| release-css · 2107 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| release-css · 2107 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| release-css · 2107 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | knownButNoDisplayedValue | 18→18 | 0/0 | 0/0 |
| release-css · 2109 | knownButEmpty | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | nameUnknownOnly | 4→4 | 0/0 | 0/0 |
| release-css · 2109 | backAsUnknown | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | declaredIdentityNotTitle | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | nonApplicableUnknownIds | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | categoryShownWithKnownIdentity | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | declaredNoIdentityNameUnknown | 0→0 | 0/0 | 0/0 |
| release-css · 2109 | partKnownNotDisplayedIds | 0→0 | 0/0 | 0/0 |

## 실제 브라우저 시험과 초기 실패

일반 시험이 외부 브라우저를 요구해 건너뛰는 조건은 Chrome과 WebKit에 전용 페이지를 열어 다시 실행했다. 최종 전체 시험은 전용 Chrome 페이지를 연결해 실행했다. DOM 범위·글리프·빈 면·기존 가로 잘림·새 윤곽의 지표 역시 양 엔진에서 실행했다.

초기 브라우저 시험은 지표 버전 1.11을 기대해 실패했다. 1.12로 고친 뒤 실제 전용 Chrome 진입점에서 합계 단언도 91과 실제 92로 어긋났다. `d039207`이 기존 92개와 새 윤곽 4개를 합친 96개를 같은 진입점에서 검증한다. 별도의 판 가로 잘림 10개를 더한 최종 양 엔진 집계는 각 106개다.

중간 통합 빌드는 고정 JSON의 잘못 붙은 헤더, 최종 판독 상태의 문자열 타입, 초기 수동 정정 코드의 읽기 전용 타입에서 실패했다. 이 기록과 수정 뒤 전체 결과를 원장에 함께 보존했다. release-css 행은 마지막 CSS 1줄 전후를 직접 비교한 추가 합성 감사다.
