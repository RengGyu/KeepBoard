# 읽을 diff 세 곳

1. `src/pieceFaceValues.ts::compactFaceContent` → `src/GenericPieceArt.tsx`
   - 중요: 압축 면의 이름·주값1·보조값1을 팩 속성 선언에서 고른다. cardType/색 이름을 제목으로 승격하지 않는다.
   - 전: 보조 속성이 모두 면에 들어가 값이 잘렸다. 후: 색은 띠, 나머지는 상세에서만 보이며 숫자 값은 라벨보다 우선한다.
   - 실패 경계: 이름 선언/값이 없으면 ‘이름 미확인’. 이름을 색이나 종류로 추측하지 않는다.
2. `src/GameEssentials.tsx` / `src/GameBoardRecord.tsx::TemplatePileChip`
   - 중요: 선택 정리 기능을 삭제하지 않고 한 접힘 영역으로 옮긴다. 더미의 전체 원 qualified ID는 칩의 회원 목록과 펼친 목록에 유지한다.
   - 전: 각 실물과 입력이 화면을 길게 채웠다. 후: 칩 탭 → 원 실물 선택 → 기존 정정 → 기록 → 저장이다.
   - 실패 경계: 압축 칩의 수와 전체 실물 수를 같은 지표로 세면 안 된다.
3. `src/photoReadingNotice.ts::photoReadingNotices`
   - 중요: 사진 전체의 유효 분모에서 `unread * 2 > total` 또는 명시 실패일 때만 안내한다. 정확히 절반은 조용히 둔다.
   - 흐름: 원 receipt/source·현재 실물·요청 속성 확인 → 사진별 중복 제거 → 선택 안내. 판독·재촬영·저장은 자동 실행하지 않는다.
   - 실패 경계: source/owner/bbox/앞면 근거가 없으면 임의로 분모를 늘리지 않는다. 이 분모는 모델의 앞면 관측 기준이며 실제 사진 가시성 정답이 아니다.

검증 범위와 정확한 명령은 [RESULTS.md](RESULTS.md)에 있다. 테스트 수는 인식 정확도가 아니다.

영어: **compact**(압축한), **badge**(배지), **dismiss**(닫기), **receipt**(원 판독 기록).
“Keep the original values.” / “The label is optional.”
“Cards show fewer fields. The value stays visible. The user can edit it later.”
