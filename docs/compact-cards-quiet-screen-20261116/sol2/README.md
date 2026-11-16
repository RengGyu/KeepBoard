# Sol2 — 사진 단위 비차단 안내

VERIFIED: 새 3파일 구현·직접 검사 후 동결/소유권 반환. 기존 src/shared/server·원값·receipt·ID·memberRefs 변경 0, 사진 열람/유료/키/commit/배포 0.

## 실제 export

- `photoReadingNotices(input: PhotoReadingNoticeInput): PhotoReadingNotice[]` — input `{pack, assertions, evidence, ownerId?, failedEvidenceIds?: readonly string[]}`, 결과 `{key,evidenceId,unread,total,failed}`.
- `PhotoReadingNotices({notices, onRetake, disabled?})` — `onRetake: (notice: PhotoReadingNotice) => void`. macOS/Vite 동명 해석 충돌을 피하려 컴포넌트 import는 `./PhotoReadingNotice.tsx`를 명시한다. 파일명 변경 없음.
- `data-photo-reading-notice`와 `data-photo-evidence`로 안내의 retake/닫기를 별도 식별한다.

accepted 최신 live 원 ID·팩/source/판본·요청 allowlist·사진 owner/epoch·기존 source geometry proof를 확인한다. 원 입력의 front/유효 bbox 물체에서 정의상 visible·실제 적용되는 속성만 센다. 같은 사진/source/piece/property 중복은 하나이며 수동 known/명시 null을 우선한다. 0은 known이다. 서로 충돌하는 source proof는 추측하지 않는다. `total>0 && unread*2>total` 또는 명시 `failedEvidenceIds`만 안내하며, 실패/과반이 겹쳐도 사진당 하나다. 정확히 반/분모0/뒷면·면미상/무효 bbox는 실패 명시가 없으면 안내 없다. raw completion만 보고 실패를 추정하지 않는다.

문구는 ‘이 사진은 대부분 읽지 못했어요 · 다시 찍기’와 닫기뿐이다. 닫기는 로컬 UI 상태, 재촬영은 명시 callback만 호출한다. 안내 자체의 자동 분석·저장 차단 API는 없다. busy 중에도 안내를 닫을 수 있다.

## 직접 검증

- `npx tsx --test tests/photo-reading-notice.test.ts`: **9/9 PASS**, exit0.
- 소유 3파일을 명시한 `tsc --noEmit --target ES2022 --module ESNext --moduleResolution Bundler --jsx react-jsx --strict --esModuleInterop --resolveJsonModule --allowImportingTsExtensions --skipLibCheck --types node,vite/client ...`: **exit0**.
- 새 3파일 whitespace 확인 PASS.
- threshold 아래/동률/과반·명시 실패·분모0·front/bbox·scope/epoch/source/live ID·허용 필드/적용성·중복·수동 known/null·crop proof·닫기/retake/저장 독립성·raw 불변을 합성 단위검사했다.
- 초기 테스트의 컴포넌트 대소문자 import 및 빈 응답에 assertion이 없다는 fixture 오류만 교정 후 재실행했다. 실제 provider 호출 없음.

로그는 Git 밖 `/Users/jeonggyuju/KeepBoard-private/compact-cards-quiet-screen-20261116/sol2/{tests.log,types.log}`. 전체 suite/build·SessionWorkspace 연결·실제 화면/저장 통합은 감독/Sol1 소유다. 감독은 명시확장자 재reload 후 Chrome 정상 표시를 보고했다(REPORTED).

## 동결 SHA256

| 파일 | SHA256 |
|---|---|
| src/photoReadingNotice.ts | 1dfee2247e317576ff6da1718c136d69bb67a9b7570b37f858890b53d85461b8 |
| src/PhotoReadingNotice.tsx | dff0f9927b56bd14b10c368655a72caeb6f8161f0572fa6a2667d157e2ef09af |
| tests/photo-reading-notice.test.ts | d811f1acdc9d23829eef78c0d3c2b9d76d89235b94f4f009f2bfac5190f6bce1 |
| private tests.log | 68b39f6b8639b5b6511e30788d66484e3eae77dd00d1f6bb4c0f5a59eedfa2a3 |
| private types.log | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 |

한계: front/visible/bbox는 저장된 reader 관측 조건이며 사람의 실제 가시성 정답이 아니다. 이미지 bytes를 새로 읽어 hash를 계산하지 않았고 기존 receipt/source proof만 재사용했다. exact 정의/source 또는 수동 native의 typed 속성 대응을 입증할 수 없으면 안내 분모를 임의 생성하지 않는다(명시 실패 예외는 유지). 사진별 정확도/실폰 Safari/실제 재촬영 품질은 미측정이다.
