# 일반 텍스트·실물 면 공백 측정

`tools/compact-ui-metrics.mjs` v1.9을 기준·변경 제품에 같은 함수로 주입한다. 기존 지표는 역사 비교를 위해 유지한다. 새 지표는 DOM/CSS 기하 근사이며 픽셀 잉크·정확도 판정이 아니다. 함수는 DOM·스크롤을 변경하지 않는다.

## 일반 텍스트 넘침

`generalTextOverflow.elements`의 단위는 **직접 비공백 텍스트 노드를 가진 표시 요소 하나(또는 아래 native form 요소 하나)**다. 배지·미확인 문구·상태·버튼·일반 라벨도 포함하며, 같은 자손 텍스트 때문에 모든 부모를 중복 집계하지 않는다. 숨김·닫힌 상세는 제외한다. 일반 페이지의 화면 밖 요소도 검사한다. 요소 자체 상자가 없는 `display:contents`도 직접 텍스트 Range가 표시되고 숨김 조상이 없으면 포함한다. 이 보완은 과거 지표의 displayed 판정을 바꾸지 않는다.

- 자체 `scrollWidth > clientWidth` / `scrollHeight > clientHeight`는 **정수 차이 1부터** 원시 초과로 기록한다. 해당 client 축이 0인 inline은 자체 scroll 판정을 하지 않고 Range 기하를 사용한다.
- 직접 텍스트 Range와 자신·조상의 overflow client box를 비교한다. `hidden`/`clip`의 실제 손실은 고정 잘림이며, 경계 판정 허용치는 **0.5 CSS px**다. 원시 전후 사각형·축·요소·차이를 보존한다.
- `auto`/`scroll` 조상은 현재 위치에서 가려진 문자를 `reachableScrollClipping`으로 별도 기록한다. 일반 viewport/페이지 경계는 고정 잘림으로 만들지 않는다.
- 실제 손실이 있고 CSS 메커니즘이 활성인 경우만 `intentionalEllipsis` 후보로 분리한다. 단일 줄 text-overflow는 nowrap/pre block container와 같은 inline 서식 문맥을 요구한다. legacy line-clamp는 양수 clamp + `display:-webkit-box/-webkit-inline-box` + vertical box-orient와 같은 inline 서식 문맥을 요구한다. 단순 display:block의 비활성 clamp, 조상 ellipsis 안의 별도 block/atomic inline 자손, 손실 없는 선언은 의도적 말줄임으로 인정하지 않는다. 확실하지 않은 잘림은 실패로 남긴다. Chrome157은 실제 legacy box를 computed `flow-root`/`inline-block`으로 정규화한다. 이때 CSS만으로 활성 여부를 인정하지 않고, 같은 단일 텍스트 노드의 Range 안에 마지막 줄의 더 짧고 겹치는 truncation fragment가 실제로 나타나거나, 요소의 inline display가 legacy box이며 경쟁하는 matched !important display·animation/transition 및 접근 불가 stylesheet가 없을 때만 보수적 대안을 인정한다. class 선언만 있고 fragment가 없는 경우는 cascade를 추정하지 않고 불명확한 실패로 남긴다. inline 부모 범위 중복이나 서로 겹치지 않는 bidi 조각은 근거가 아니며 text-overflow 선언과 혼합된 불명확한 경우도 대안에서 제외한다.
- 최종 `generalTextOverflow.count`는 의도적 말줄임을 제외한 **자체 scroll 초과 또는 고정 Range 잘림** 요소 수다. 자체 스크롤 요소의 초과도 원시 요구대로 남으며, 조상 스크롤 접근 가능성은 별도 필드로 확인한다. 하나의 요소에 의도적 손실과 별도의 비의도적 손실이 있으면 후자는 계속 센다.

Range는 글꼴 배치 상자다. 정확한 glyph 픽셀, 가림, clip-path, 둥근 모서리, 변환·마스크와 다를 수 있다. 표시된 input의 현재 값/placeholder, textarea 현재 값, native select의 선택된 option 라벨도 각각 포함한다. Range가 없는 native 텍스트는 자체 scroll/client 초과만 판정하고 glyph·조상 잘림은 `unverified-no-dom-range`로 남긴다. 초과가 없더라도 native 글자/placeholder의 완전 표시를 보증하지 않는다. textarea의 오래된 초기 DOM 텍스트는 중복 집계하지 않는다. password 값은 마스킹하며 hidden input·비문자 checkbox/radio/range/color/file/image 제어와 CSS 생성 문자는 제외한다.

## 실물 면 공백 면적

`physicalFaceBlankArea`는 기존 physical face/art/pile-chip 선택과 중첩 제거를 재사용한다. 각 면의 실제 요소 상자를 현재 내부 overflow에 맞게 자르고 다음 정보 영역의 **면적 합집합**을 뺀다.

1. 직접 비공백 텍스트 Range 영역. 미확인 문구도 실제 표시 텍스트이므로 포함한다.
2. 실제 SVG `getBBox` 변환 영역 또는 이미지 요소 영역. 압축 면의 숨김 배경 장식 아트는 제외한다.
3. exact qualified presentation metadata와 실제 CSS 색이 일치하는 알려진 4px 색띠.
4. 저자가 명시한 색 정보 셀. `data-compact-category-color`는 실제 `backgroundColor`와 같아야 하며, `data-compact-property`·`data-compact-category-value`가 같은 qualified metadata의 property·`rawValue`와 정확히 일치해야 한다.

일반 흰색/유색 배경·테두리·그림자·content 컨테이너 전체는 정보로 세지 않는다. 정보가 겹쳐도 면 안에서 중복 가산하지 않는다. 실물 면끼리는 각각 별개 면적이며 겹친 별도 실물도 별도 분모다.

`ratio = 합계 blankAreaPx / 합계 faceAreaPx`는 면적 가중 공백률이다. 표시된 페이지 전체 면을 포함하고 페이지 화면 밖이라는 이유로 제거하지 않는다. `firstViewport`는 초기 viewport 안의 면적만 별도로 집계한다. 내부 스크롤은 초기 위치를 유지한다. 각 면의 box·clipped faceRects·정보별 raw/paintRects·면적을 보존한다.

텍스트 상자 내부 공백, SVG 내부 빈 공간, 이미지 object-fit 여백, 말줄임 glyph·CSS 생성 아이콘은 픽셀 단위로 해결하지 않는다. 따라서 공백률 감소를 인식 정확도나 의미 정보 증가로 주장하지 않는다.

## 기존 핵심 노출 입력과 색 셀

기존 핵심 사실 ID·정답 분모·qualified 후보·채점은 유지한다. 같은 속성의 authored 색 셀만 위 정확한 property·원 literal·실제 색 일치로 표시 근거가 될 수 있다. 짧은 표시 라벨은 metadata `displayedLabel`과 정확히 일치해야 하며 원 `text`·`rawValue`를 보존한다. 다른 속성의 같은 숫자/색이나 임의 부모 배경은 대체 근거가 아니다.

검증용 export는 기존 `compactMetricsBrowserTest` 26개, `compactUsefulnessBrowserTest` 20개, `generalPaintBrowserTest` 30개다. 같은 scratch page에서는 순차 실행한다. Node 직렬화 검사와 실제 브라우저 기하 검사는 구분하여 보고한다.
