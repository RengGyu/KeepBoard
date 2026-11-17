# 같은 화면 전후 측정

기준은 `a6ba62d`의 독립 작업 사본이다. 실제 createApp + Vite와 저장 응답 복사본만 사용하고 provider/외부 fetch를 차단한다. 기존11기록×Chrome2방향22조건 + 개발용6사진×Chrome/WebKit iPhone근사12조건을 같은 함수로 비교한다. 이전 봉인 Calico portrait1조건은 홀드아웃 값 노출을 위해 별도 추가한다. 새 판독·사진 교체·정답 재채점은 없다.

모든 직접 텍스트 요소를 단위로 scroll/client 크기와 조상 overflow의 Range 잘림을 검사한다. 직접 텍스트가 없는 상위 컨테이너를 거듭 세지 않는다. 원시 own-scroll 차이는 양의 정수 그대로, Range 기하 오차 허용은0.5 CSSpx다. 의도한 가로 말줄임/줄 제한과 도달 가능한 중첩 스크롤은 각각 별도 기록한다. 이동판 경계에서 일부만 보이는 요소는 별도 파생 표에서도 공개한다. 자체/고정 잘림0을 이동판을 포함한 전체 잘림0으로 표현하지 않는다. 네이티브 입력값/placeholder/textarea/선택 option은 scroll/client를 검사하며 네이티브 글자 Range는 미검증이다. 자세한 기준과 fixture는 [METRIC_DEFINITION.md](METRIC_DEFINITION.md)에 둔다.

빈 카드 면적 비율은 표시된 각 실물 면적에서 텍스트 Range·아이콘 경계·정확한 qualified 속성과 원문에 연결된 알려진 색띠/선언 색 칸의 합집합을 뺀 뒤 면적 가중한다. 일반 배경·테두리·그림자는 정보로 세지 않는다. 전체 레이아웃과 첫 화면 안의 비율을 각각 보존한다. 실제 픽셀의 잉크/가림·둥근 모서리·이미지 내부 공백을 완전히 해석하는 지표는 아니다.

핵심 정보 노출은 이전 라운드의 `core-facts-color-corrected.json`을 그대로 사용한다. 새27개+이전봉인9개=36개 분모, 사실/정답/qualified 후보는 고정한다. 선언 색/짧은 이름은 같은 원 속성+정확한 literal과 연결될 때만 그 사실의 표시로 인정한다. 다른 숫자나 임의 배경은 대체가 아니다. 첫 화면 내용 비율은 실제 실물 직사각형의 세로 합집합/화면 높이이며 빈 카드 비율과 구분한다.

사진·응답·키·원시 JSON·전후 첫 두 화면 캡처는 `/Users/jeonggyuju/KeepBoard-private/screen-polish-20261117/`에만 둔다. 표는 지표마다 악화 사례/게임과 개선 사례/게임을 각각 보고하며 개선으로 악화를 상쇄하지 않는다. WebKit은 에뮬레이션이며 실제 iPhone Safari 인증이 아니다.

최종 함수 v1.9의 실제 Chrome fixture는76/76이다. class-only clamp 중 computed display가 정규화되고 실제 단축 fragment가 없는 경우는 말줄임으로 확정하지 않아 실패 후보로 남긴다. 이 보수적 제한을 같은 기준·변경 화면에 적용했다. 이번35조건의 native form 텍스트 단위는 전후 모두0이다. 표시 CSS 생성문자86개는 모두 영역 제목의 장식 `›`이며 Range glyph 판정 범위 밖임을 별도 inventory에 남겼다.

2026-11-18 사용자 결정: 이동판 경계의 일부 노출은 별도 집계하고 현재 배치를 유지한다. 이 예외는 고정 hidden/clip 잘림이나 자체 scroll 초과를 면제하지 않는다.
