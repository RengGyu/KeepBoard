# Astra — 공용 이름 맞춤과 지속 측정

VERIFIED: 소유 범위의 공용 컴포넌트·측정 함수·집중 검사를 작성했다. 기존 제품 파일은 수정하지 않았다. 측정 파일만 먼저 작성했고, 감독의 `BASELINE COMPLETE` 이후 새 제품 파일을 작성했다. 최종 11×2 Chrome·전체 테스트·빌드는 감독 담당이며 이 문서는 해당 마감 결과를 대신하지 않는다.

- [CompactName](../../src/CompactName.tsx): named `forwardRef<HTMLElement, CompactNameProps>`, `children: string`, `<strong>` 루트. 기존 class/style/data/aria 속성·ref를 받고 전체 이름을 기본 title/aria-label로 유지한다. 공백 이외의 연속 문자열을 한 span으로 만들어 단어 안에서는 줄을 나누지 않는다. 최대 2줄이며 각 단어는 독립적으로 말줄임할 수 있다.
- [DOM 맞춤](../../src/compact-name-fit.ts): 단어의 실제 `scrollWidth`를 가용 폭과 비교한다. 회전·확대된 판의 뷰포트 사각형과 로컬 폭을 섞지 않는다. 단어가 넘칠 때만 작성된 기본 크기부터 10px까지 줄이고, 여전히 넘치면 말줄임한다. ResizeObserver, 창 resize, 글꼴 준비/완료, 내용·클래스·style 변경 시 다시 맞춘다. 매번 작성된 기본 크기를 복구하므로 넓어진 화면에서 재확대된다. 저장 값은 바꾸지 않는다.
- [측정 함수](../../tools/compact-ui-metrics.mjs): `export async function measureCompactUI(options = {})`, `compact-ui-metrics/1.1` 동결. `function.toString()`으로 브라우저에 전달한다. 이름의 비공백 단어를 실제 Range로 읽고 같은 줄의 조각을 묶는다. `counts.wordSplit`은 클리핑 전 레이아웃의 분리이며 `candidatePaintWordSplit`·잘린 사각형·뷰포트 포함 여부를 별도로 기록한다. 후자는 실제 래스터 글자나 가림을 증명하지 않는다.
- `questionLikeVisibleTotal`은 보이는 `확인 필요/미확정/근거` 문구 전체다. `closedDisclosureLabels`는 접힌 요약의 하위 수치이고 `questionLikeStatuses`는 나머지다. 어느 것도 실제 `userQuestions` 수가 아니다. 종류/선언 이름과 같은 카드 제목, 행동 요구, 사진 예외 안내, 이름·값 넘침, 빈 HTML 얼굴, 페이지 높이도 기록한다. 판 면적은 뷰포트에 들어온 판 컨테이너의 합집합으로 계산한다.

VERIFIED: `node --import tsx --test tests/compact-name.test.ts tests/compact-ui-metrics.test.ts` — 8 통과, 0 실패, 감독 소유 Chrome이 필요한 테스트 1개 명시적 skip. 새 TS/TSX 및 두 검사 파일만 대상으로 한 TypeScript 검사 통과. `npx tsx` 실행기는 sandbox IPC EPERM으로 실행되지 않아 Node의 `--import tsx` 경로를 사용했다.

REPORTED: 감독이 실제 Chrome scratch 페이지에서 [측정 DOM fixture](../../tests/compact-ui-metrics.test.ts)를 실행하여 13/13 통과했다. [실제 결과](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/metric-dom-test.json). 해당 실제 DOM 검증은 위 Node 직렬화 검사와 별도 근거다.

[이름 DOM fixture](../../tests/compact-name.test.ts)는 실제 SSR markup·CSS·DOM fitter로 12개 검사를 제공한다. 감독 실행 방법: `compactNameBrowserTest` 함수 문자열에 `compactNameDOMFixture`를 인자로 전달한다. 10px/말줄임, 폭·내용 변경 후 재확대, 숫자 22px, 회전 좌표, 두 줄, 실제 단어 범위를 검사하고 임시 iframe을 제거한다. Node의 제어된 기하 단위 검사를 실제 브라우저 검증으로 합산하지 않는다.

REPORTED: 이름 fixture도 실제 Chrome에서 **12/12 통과**, `wordSplit = 0`, 측정 버전 1.1. [실제 결과](/Users/jeonggyuju/KeepBoard-private/compact-ui-regression-20261117/name-dom-test.json). 180px 폭의 긴 이름은 20→16.01px, 45px 폭의 초장문은 10px+말줄임, `104`는 22px을 유지했다. 최초 검사는 같은 줄의 말줄임 사각형 두 개를 줄 분리로 오판했다. 제품 변경 없이 검사만 고정 측정 함수의 줄 묶기 판정을 사용하도록 수정한 후 재실행했다. 이 fixture는 DOM 맞춤 함수를 직접 호출하며 React의 자동 이벤트 연결을 종단 검증한 결과는 아니다.

제한: Range는 말줄임·line-clamp 뒤의 텍스트도 반환할 수 있다. clip-path, 실제 글자 잉크·겹침, 회전된 클립의 정확한 모양은 자동 측정 범위 밖이다. `clippedWords`에는 스크롤 밖의 이름도 포함된다. 빈 얼굴은 HTML 휴리스틱이며 네이티브 SVG를 제외한다. 원 데이터와 연결되지 않은 제목은 `unboundCardTitles`로 남긴다. 실제 22개 화면의 `wordSplit = 0` 및 전체 마감은 감독의 최종 근거로 확인해야 한다.
