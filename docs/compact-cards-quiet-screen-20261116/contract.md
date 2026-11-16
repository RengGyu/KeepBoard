# 표시 계약 — 감독 고정, 구현 전

기준 a425774. shared/server/프로필은 읽기 전용. 값·ID·receipt·memberRefs·공유 displayOrder를 수정하지 않는다. 원사진을 보고 제품 로직을 고치지 않는다.

Sol1은 압축 면/줄/더미/선택 정리 UI 및 관련 src/CSS·tests를 소유한다. Sol2는 새 `src/photoReadingNotice.ts`, `src/PhotoReadingNotice.tsx`, `tests/photo-reading-notice.test.ts`만 소유한다. root는 계약/측정/격리 서버/통합/문서/커밋을 소유한다. 서로 소유를 되돌리지 않는다.

사진 안내 최소 소비 계약: `photoReadingNotices({pack,assertions,evidence,ownerId?,failedEvidenceIds?}): PhotoReadingNotice[]`, `{key,evidenceId,unread,total,failed}`. 실패가 명시됐거나, 앞면·유효 input bbox 물체의 요청된 적용 가능 visible 속성에서 `total>0 && unread*2>total`일 때만 한 사진당 한 안내다. 정확히 반이면 안내 없음. 분모0은 실패 명시가 있을 때만 안내다. 실제 source/owner/capture epoch·live 원 ID를 검증한다. 수동 정정은 현재 값을 우선하며 raw는 쓰지 않는다. 기존 applicable helper는 읽기 전용 재사용, 새 개별 질문은 만들지 않는다.

`PhotoReadingNotices({notices,onRetake,disabled?})`는 사진별 한 줄 '이 사진은 대부분 읽지 못했어요 · 다시 찍기'와 닫기를 제공한다. retake는 기존 촬영 callback이며 안내만으로 호출/저장 차단하지 않는다. dismissal은 UI 상태다. Sol2는 실제 export가 생기면 알린다. Sol1은 SessionWorkspace에서 현재/저장 사진과 명시 실패 metadata를 넘겨 소비한다.

압축 면은 이름/주값1/보조1/미확인 n만. 속성 역할은 PropertySpec의 id/label/type/options/literalNumberText에서 공통으로 선택한다. 색은 띠·테두리, cardType 등은 상세에만. 이름 외 값 요소는 `data-compact-value`로 표시해 글자 잘림 검사를 하며 줄바꿈/ellipsis 없이 값 전체를 보인다. 제목은 별도 `data-compact-name`, 최소10px·최대2줄·전체 aria/title이다. 공유 순서대로 row/column/pile은 축 상태와 무관하게 가로, 하위 pile은 한 카드 칩 단위다. 닫힌 pile은 대표 원 ID를 실제 버튼에 유지하고, 펼치면 나머지 원 ID가 각각 한 번 나타난다. 40 고유 실물 보존은 축약 시 `data-*` 회원 목록과 펼침 후40버튼으로 확인하며, 기본 화면에 숨겨진 중복 버튼을 억지로 두지 않는다.

측정 정의는 결과 전에 고정한다. ① 기본 접힘 상태에서 보이는 enabled 상태 수정·입력/연결/재촬영 버튼과 input/select/textarea 수(저장은 별도). 결과 카드·더미 탭/뒤로·게임탭·접힘 메뉴는 탐색이므로 제외하고 원소 목록을 보존한다. 전체 페이지와 첫2화면을 함께 기록한다. ② 압축 값 요소의 scrollWidth>clientWidth 수; 이름은 허용된 말줄임이므로 별도 숫자로 분리하며 숫자 값의 잘림도 별도 검사한다. 이전 화면은 동일 의미의 기존 primary/auxiliary strong을 측정한다. ③ document scrollHeight CSSpx. viewport390×844/844×390, DSF2 고정. 사진 안내가 존재하면 retake/닫기 수는 안내로 따로 기록하며 ①에서 숨겨 성공으로 세지 않는다.

저장소: 이 라운드의 모든 로그·원본/소스 사본·1000줄 초과 JSON은 `/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/`에 둔다. repo에는 짧은 요약·코드/테스트·SHA와 절대 경로만. 테스트 npx tsx --test, root 최종 npm run build.
