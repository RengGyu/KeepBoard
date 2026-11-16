# 읽을 diff 세 곳

1. `src/pieceFaceValues.ts:compactFaceContent/compactFaceContexts` — 기존에는 카드 이름·숫자 외 텍스트가 사라졌다. 이제 선언 식별 텍스트도 검토하되 종류명/균일값/색은 제목에서 제외한다. 모름은 값이 서로 다르다는 증거가 아니다. 실제 이름은 우선한다.
2. `src/GenericPieceArt.tsx:GenericPieceArt` — 명시된 현재 뒷면이면 앞면 숫자·색·미확인 배지보다 먼저 뒷면을 그린다. 원 readout과 상세 raw 경로는 유지한다. 저장값을 채우는 코드가 아니다.
3. `tools/compact-face-audit.ts:auditOne/runAudit` — 실제 제품 selector와 렌더러를 호출하며 동일 inputSHA·원 계약 pin을 확인한다. 새 결과를 보고 합성 입력을 바꾸지 않는다. singleton 합성은 값 분포의 증거가 될 수 없다.

흐름: 계약/현재값 → 표시 범위의 같은 종류 값 분포 → 공통 선택기 → 압축 면. 원값/receipt는 그대로 둔다. Tests show display behavior. They do not prove reading accuracy.

영어: identity(식별 정보), fallback(대체 표시), uniform(동일한), evidence(근거). “Keep the raw value.” “Use the same input.” The name comes first. A back stays a back.
