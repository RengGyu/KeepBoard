from pathlib import Path
import json,hashlib,datetime
base=Path('docs/gameplay-restoration-20261115');out=base/'expert-review/final'
load=lambda p:json.loads(Path(p).read_text())
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
write=lambda n,d:(out/n).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
bounded=load(base/'expert-review/bounded-cases.json'); replay=load(out/'bounded-replay.json');initial=load(out/'source-pin.json')
source_recheck=[{**f,'finalSHA256':sha(f['path']),'finalMatches':sha(f['path'])==f['expectedSHA256']} for f in initial['sourceFiles']]
assert all(f['finalMatches'] for f in source_recheck)
frozen=[{**f,'finalSHA256':sha(f['path']),'unchanged':sha(f['path'])==f['sha256']} for f in initial['evidenceFiles'] if '/expert/' in f['path'] or '/expert-review/' in f['path']]
assert all(f['unchanged'] for f in frozen)
screens=[]
for index in ['screens.json','review-screens.json']:
 for c in load(base/'supervisor'/index)['cases']:
  p=base/c['file'];screens.append({'gameId':c['gameId'],'kind':'explicit-correction' if index.startswith('review-') else 'pristine-saved-response','path':str(p),'sha256':sha(p),'width':c['width'],'height':c['height'],'inspection':'directly viewed supplied raster; no independent browser interaction'})
paths=[base/'sol1/source-freeze.json',base/'sol2/source-inventory.json',base/'sol1/README.md',base/'sol2/README.md',base/'supervisor/screens.json',base/'supervisor/review-screens.json',base/'supervisor/review-scenarios.json',base/'supervisor/review-manifest.json']+list((base/'supervisor/review-structures').glob('*.json'))
inputs=[]
for game,i in bounded['inputs'].items():
 for k,expected in [('viewPath','viewSHA256'),('photoPath','photoSHA256')]:
  actual=sha(i[k]);assert actual==i[expected];inputs.append({'gameId':game,'path':i[k],'sha256':actual,'matchesFrozenBoundedInput':True})
pin={'verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceFiles':source_recheck,'sourceFreezeMatches':True,'frozenRequirementsAndCases':frozen,'evidenceFiles':[{'path':str(p),'sha256':sha(p)} for p in sorted(paths)],'inputs':inputs,'captures':screens,'snapshots':{g:{'beforeSemanticRevision':s['before']['semanticRevision'],'afterSemanticRevision':s['after']['semanticRevision'],'profileSHA':s['after']['profileSHA'],'structureFile':str(base/f'supervisor/review-structures/{g}.json'),'structureSHA256':sha(base/f'supervisor/review-structures/{g}.json')} for g,s in replay['snapshots'].items()},'qualification':'33 source entries match their supplied inventories. Capture bytes and exported structures pinned; capture origin/live HTTP operations remain supervisor-reported.'}
write('evidence-pin.json',pin)
case_notes={
'HAN-1':('VERIFIED','선택한 빨강4·초록2만 공용 불꽃 역할에 들어가며 별도 색 lane으로 표시된다. lane meaning은 display-only이고 실제 더미/물리 순서로 표시하지 않는다.','공용 불꽃 아래 색별 모아보기 · 실제 순서와는 달라요가 보이고 다른 미정 카드가 분리된다.','하나비는 색별 불꽃을 구분한다. 아래 가린 카드·완성 진행·점수는 검증하지 않는다.'),
'HAN-2':('VERIFIED','고립 빨강1만 discard로 분리된다. 같은 빨강인 p3는 fireworks에 남고 나머지 역할을 일괄 변경하지 않는다. 마지막 역할 정정 undo도 메모리에서 확인했다.','공개 버림에 빨강1이 따로 보이며 빨강4와 합쳐지지 않는다.','버림 후보는 사진+규칙의 추론이다. 이 시연은 그 역할을 확인했다고 가정한 동작이며 버린 이유·차례는 미상이다.'),
'AZU-1':('UNCLEAR','네 타일 wall 역할은 반영된다. quad+localUp으로 수용 가능한 frame이나 template-positions가 없고 cell gap이 남는다. r1c1..3의 실제 주소 수용은 실행되지 않았다.','벽 아래 네 타일이 사진 배열로 보이며 정식 칸 복원을 주장하지 않는다.','아줄 wall role과 칸 주소는 별개다. 원 board bbox만으로 원근/방향을 확정하지 않는다. 세 타일의 r1c1..3 수용·재개는 유보한다.'),
'AZU-2':('UNCLEAR','p16·p21 두 파랑의 entity ID는 다르며 합쳐지지 않는다. r2c2 주소 및 빈 r2c1 유지의 실제 frame/cell 시연은 없다.','파랑 두 개가 별개로 보이지만 이 화면을 r2c2/빈칸 검증으로 세지 않는다.','인쇄 패턴은 실물 타일이 아니다. 이 시연에서는 칸 주소가 없어 앞 빈칸으로 당겨지지 않는다는 조건을 검증할 수 없다.'),
'CAR-1':('VERIFIED','p30 map 역할만 정정되고 p4 follower의 역할·feature 연결은 미상이다. 실제 tileNeighbors=0, network components=0이며 연결 지도를 생성하지 않는다.','성장하는 지도는 한 타일의 사진 배열이다. 사진 기준 배열 · 판 위치 확인 필요가 보이며 연결 지도 화면은 아니다.','사진에 대응할 유일한 별도 이웃 타일 관측이 부족하다. 실제 확정 cardinal edge0을 유지하며 coarse on-tile 사진 대응을 feature 부착으로 승격하지 않는다.'),
'CAR-2':('VERIFIED','p33 한 follower만 track으로 이동한다. 원 literal follower의 색/자세를 사용하고 다른 실물·점수값·사람을 새로 만들지 않는다.','점수판 묶음의 검정 서 있는 말이 보이며 정확 점수는 표시하지 않는다.','점수 트랙 말 역할과 정확 점수·플레이어 식별은 별개다. 정확 점수/사람은 유보다.'),
'DOM-1':('VERIFIED','DUCATO3·PROVINCIA6은 각각 별도 singleton visible-pile이다. 보이는 윗장 하나라는 뜻이며 예상 하부·더미 총수를 생성하지 않는다.','각각 같은 더미 · 관측 1개, 확인된 윗장, 보이는 실물만 표시 · 내부 순서·숨은 총수 미확정으로 표시된다.','Supply 역할은 사진+규칙의 후보를 확인했다고 가정했다. 관측 1개를 남은 카드 총수 1장으로 읽으면 안 된다. 정확 판본/왕국 전체 구성을 확정하지 않는다.'),
'DOM-2':('VERIFIED','중앙 TENUTA1과 전경 TENUTA1의 기존 ID가 분리 유지되고 어느 explicit supply pile에도 자동 편입되지 않는다. 전경 역할·owner는 미상이다.','역할 미확정 영역에 동명 카드가 별개로 남으며 명시 공급 더미와 합쳐지지 않는다.','같은 이름·요청 필드로 같은 물리 더미 또는 사람을 확정하지 않는다. 전경의 hand/discard/play 역할은 유보다.')}
cases=[]
for i,c in enumerate(bounded['cases']):
 verdict,observed,screen,boundary=case_notes[c['id']];s=replay['snapshots'][c['gameId']]
 cases.append({'caseId':c['id'],'gameId':c['gameId'],'verdict':verdict,'frozenCaseReference':{'path':str(base/'expert-review/bounded-cases.json'),'pointer':f'/cases/{i}'},'sourceReferences':[{'alias':o['alias'],'assertionId':o['assertionId'],'pieceId':o['pieceId'],'evidenceId':o['evidenceId'],'rawBBox':o['rawBBox'],'sourcePointer':o['sourcePointer']} for o in c['observations']],'photoCorrespondence':{'status':'VERIFIED-bounded-existing-photo-match','basis':c['mapping']['basis'],'referenceOnly':True},'roleAuthority':'photo+frozen official-rule inference; supervisor demonstration assumes explicit confirmation, no independent human verification','sourceAndExport':{'status':'VERIFIED' if verdict=='VERIFIED' else 'VERIFIED-partial','finding':observed,'afterSemanticRevision':s['after']['semanticRevision'],'sourceQualifiedMembers':next(v['members'] for v in s['after']['selected'] if v['caseId']==c['id'])},'actualSuppliedScreen':{'status':'VERIFIED' if verdict=='VERIFIED' else 'UNCLEAR-for-cell-address','path':str(base/f"supervisor/captures/{c['gameId']}-review.png"),'finding':screen},'remainingBoundary':boundary,'saveReopenResume':{'direct':'VERIFIED: exported scene JSON reprojects with original bounded source refs in memory; last-command undo does not change raw assertions','liveOperation':'REPORTED: supervisor manifest commit/reopen/resume and stored raw equality; reviewer did not operate HTTP/browser'},'materialDefect':None})
chain=[
 {'stage':'pack cue → request','status':'VERIFIED-source','files':['gamepacks/restoration-profiles/source/{game}.json','shared/restorationProfile.ts:79','server/hostedObservation.ts:22','server/hostedObservation.ts:29'],'finding':'게임별 visible cue·역할·component 제약이 선택 범위로 들어간다. 공개 촬영 범위에 보이는 player-board의 공개 역할을 허용하되 owner_private와 구분한다. scene/v2는 명시 opt-in이고 요청 area를 관측 role로 사용하지 않는다.'},
 {'stage':'request → strict decoder → projection','status':'VERIFIED-source-and-synthetic','files':['server/ai/sceneWire.ts:4','server/ai/sceneWire.ts:6','shared/sceneReading.ts:15','shared/sceneReading.ts:35','shared/sceneProjection.ts:53'],'finding':'v2 capabilities, profile, literal refs, image/panel, source transform 증거를 검증한다. 이웃 축/방향이 부족하면 null로 유보한다. 중복/상충 region membership을 조용히 확정하지 않는다. 신규 모델 응답은 검증하지 않았다.'},
 {'stage':'planner → source-qualified bodies','status':'VERIFIED-source-and-bounded-replay','files':['shared/roleStructure.ts:10','shared/roleStructure.ts:17','shared/roleStructure.ts:32','shared/sceneDisplay.ts:56'],'finding':'source/epoch/definition 호환 실물만 구조화하며 기존 native/canonical/manual 표시가 우선한다. semantic lane은 display-only, explicit pile은 visible subset, grid는 유효 frame+방향 필요, network는 실물 이웃 증거만 쓴다. 실제 CAR cardinal0은 photo fallback으로 남는다.'},
 {'stage':'explicit correction → existing UI → unknown preservation','status':'VERIFIED-source-snapshot-supplied-capture','files':['server/restorationState.ts:18','server/restorationState.ts:23','server/restorationState.ts:25','server/restorationState.ts:37','src/RestorationSceneView.tsx:69','src/RestorationSceneView.tsx:77','src/RestorationSceneView.tsx:99'],'finding':'선택 subset 역할/더미와 revision-qualified 명령을 사용한다. 표시용 색 lane·보이는 관측 수·미정 역할을 분리한다. 수용하지 않은 주소/숨은 총수/사진밖 실물/정확 사람을 채우지 않는다. 사진이 보여주는 과거 snapshot의 의미만 판정했다.'}
]
report={'version':'bounded-semantic-final-review-v1','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'동결 선행 게임 요구와 동일 제한 실사진 8사례의 조건부 의미 표시 검토','result':'완료: material semantic defect는 검토 범위에서 발견되지 않았다. 6 VERIFIED / 2 UNCLEAR이며 전수 정답·자동복원 품질·독립 인간 인증이 아니다.','runtime':load(out/'runtime-pin.json'),'evidencePin':'evidence-pin.json','requirements':{'rules':str(base/'expert/game-semantics.md'),'structuredRules':str(base/'expert/game-semantics.json'),'boundedCases':str(base/'expert-review/bounded-cases.json'),'unchanged':True},'counts':{'boundedCases':8,'VERIFIED':6,'FAILED':0,'UNCLEAR':2,'NOT_APPLICABLE':0,'meaning':'검토 상태 분류 수. 판독/자동복원 정확도 분자·분모가 아님'},'evidenceSeparation':{'code':'33/33 supplied source inventory entries match; targeted functions directly read','boundedReplay':'existing originals + exported explicit-correction scenes → current actual projection/display; in-memory last command undo only','actualScreens':'12 supplied PNGs directly viewed: pristine8 + correction4; file bytes pinned','syntheticRegression':'3 selected existing focused decoder/UI tests directly passed; synthetic literals/structure are not actual photo reader results','supervisorOperations':'REPORTED: original capture provenance, stored raw equality and live commit/reopen/resume; reviewer did not execute those live flows','providerCalls':0,'independentHumanRoleCertification':False,'automaticQualityMeasured':False},'implementationChain':chain,'cases':cases,'contextOnlyScreens':[
 {'gameId':'rummikub','status':'NOT_APPLICABLE-bounded-case','finding':'기존 native 사진 줄·배열 추정 표시를 확인했다. 실제 합법 meld 회원/joker 역할 정답은 검증하지 않았다.'},
 {'gameId':'sagrada','status':'NOT_APPLICABLE-bounded-case','finding':'기존 canonical 창문 18칸과 기타 묶음 표시를 확인했다. 주사위/라운드 슬롯의 원사진 정확도를 새로 검증하지 않았다.'},
 {'gameId':'lost-cities','status':'NOT_APPLICABLE-bounded-case','finding':'기존 양측·중앙 버림·미분류 표시 보존을 확인했다. 인물 매핑/전체 expedition 정확도는 판정하지 않았다.'},
 {'gameId':'seven-wonders','status':'NOT_APPLICABLE-bounded-case','finding':'기존 확인/추정 묶음과 미연결 영역을 확인했다. 큰 캡처 축소 상태에서 모든 라벨/회원은 읽지 못했다. GIZAH(A) 사진의 구판·정확 printing 미상 경계는 유지한다.'}],
 'preservation':{'frozenExpertAndBoundedInputs':'VERIFIED unchanged hashes','originalAssertionsInReplay':'VERIFIED unchanged digest before/after projection and last-command undo on memory clone','liveSavedOriginalAssertions':'REPORTED supervisor manifest, not independently operated','unknowns':'VERIFIED limited captures and structures preserve remaining roles, no Azul cell acceptance, no CAR edge, no pile hidden depth'},'materialDefects':[],'recommendations':[],'remainingUncertainty':['AZU-1/AZU-2 actual frame/cell acceptance and persistence unexecuted; no condition for complete address demonstration was supplied','No uniquely corresponding extra CAR neighbor record, so actual cardinal0 remains; precise follower feature unattached','Photo role hypotheses were assumed confirmed for explicit-correction demonstrations; no independent human confirmation','Exact printing/edition and private-information reconstruction were not established by these public bounded examples','Runtime reading quality, mobile interaction speed, whole-board completeness and physical-device performance not measured'],
 'validation':{'boundedReplayCommand':'node --import tsx docs/gameplay-restoration-20261115/expert-review/final/review.mts','boundedReplayResult':'PASS-source-qualified-replay','focusedSyntheticCommand':"node --import tsx --test --test-name-pattern='new strict v2 schema|crop source maps once|v2 decoded visible piles' tests/gameplay-role-structure.test.ts tests/gameplay-structure-ui.test.ts",'focusedSyntheticResult':{'tests':3,'pass':3,'fail':0},'probeCorrection':'초기 자체 probe의 Azul frames.length===0 가정을 철회했다. legacy bbox frame 3개는 있어도 quad+localUp이 없어 주소 수용 불가가 정확한 기준이다. 제품 결함으로 세지 않았고 수정한 probe가 통과했다.'},'writeBoundary':'Only expert-review/final/** artifacts written; product, original answers, frozen expert/bounded cases and PROJECT_CONTEXT not modified under task-specific authority.'}
write('final-review.json',report)
rows='\n'.join(f"| {c['caseId']} | {c['verdict']} | {c['sourceAndExport']['finding']} |" for c in cases)
md=f'''# 동결 구현 의미 검토

검토한 제한 사례에서 material semantic defect는 발견되지 않았다. **VERIFIED 6건, UNCLEAR 2건(아줄 주소)**이다. 이 분류는 명시 정정 뒤의 표시 동작에 대한 판단이며 자동 판독 정확도·원사진 전수 정답·독립 인간 인증이 아니다. 기존 게임 요구와 사진 대응 기준은 바꾸지 않았다.

## 근거 범위

- **VERIFIED — 소스:** Sol1 8 / Sol2 25개 inventory 항목의 SHA가 일치한다. pack cue → 요청 → strict decoder → planner → 기존 body/정정 경로를 직접 읽었다. [evidence-pin.json](evidence-pin.json)에 소스·입력·snapshot revision·캡처 SHA를 고정했다.
- **VERIFIED — 제한 재현:** 원답에 export한 명시 정정 partition을 연결해 실제 `projectRestorationScene`/`resolveSceneDisplay`로 재투영했다. source-qualified assertion/piece/evidence ID를 대조하고 네 게임의 마지막 명령 undo를 메모리 clone에서 실행했다. [bounded-replay.json](bounded-replay.json), [review.mts](review.mts).
- **VERIFIED — 화면:** 제공된 실제 앱 캡처 12장(원답8 + 정정4)을 직접 확인했다. 원답의 역할 미정 상태와 정정한 소수 실물만 달라지는 화면을 구분했다. 별도 브라우저/HTTP/기기 조작은 하지 않았다.
- **VERIFIED — 합성 회귀:** 기존 decoder/UI 테스트 중 3개를 선택 실행해 모두 통과했다. [focused-synthetic-tests.log](focused-synthetic-tests.log). 합성 이웃/더미 입력의 경로 검증이며 실사진에 그 관계가 관측됐다는 증거가 아니다.
- **REPORTED — 저장 동작:** 감독 manifest의 실제 명령·rawRecordSHA·commit/reopen/resume 성공. export JSON 재투영과 메모리 undo는 직접 확인했지만 live 저장 조작과 저장소 raw 비교는 독립 재실행하지 않았다.

실행 설정은 actual/effective/runtime `gpt-6.1-sol / high`, Normal(default)로 직접 재확인했다. [runtime-pin.json](runtime-pin.json).

## 동일 bounded 사례 판정

| 사례 | 판정 | 직접 확인한 의미와 한계 |
|---|---|---|
{rows}

각 사례의 원 bbox·원 출처·assertion/piece ID와 source-qualified 표시 ID는 [final-review.json](final-review.json)에 기록했다. 원사진 대응과 게임 역할의 근거는 동결 [bounded-cases](../bounded-cases.md)를 참조한다. 사진 대응은 제한 실물의 기존 대응이고, 불꽃/버림/Supply 등의 역할 후보는 사진+공식 규칙의 추론을 확인했다고 **가정한** 시연이다.

## 화면이 뒷받침하는 범위

하나비 정정 화면은 빨강4·초록2를 공용 불꽃의 별도 색 lane에, 빨강1을 공개 버림에 둔다. `색별 모아보기 · 실제 순서와는 달라요`가 있어 물리 더미/순서로 승격하지 않는다. 원답은 역할 미정이며 나머지 실물의 역할을 자동 채우지 않는다.

아줄 정정 화면의 네 타일은 벽 역할에 들어가지만 사진 배열이다. 유효한 외곽·방향·칸 정정을 실행하지 않았으므로 **r1c1..3, r2c2와 빈 r2c1 보존의 실제 주소 수용은 UNCLEAR**다. 기존 bbox frame이 3개 있다는 사실은 주소 확정 근거가 아니다. 같은 파랑 ID 둘은 별개로 유지한다.

카르카손 정정 화면은 p30 지도 타일 한 개와 p33 점수판 말만 역할을 구분한다. actual `tileNeighbors=0`, planner network component=0이며 사진 fallback을 유지한다. manifest의 `tile-network:1`은 구조 객체 수로, 연결 지도 하나의 완성이 아니다. p4 follower의 정확 feature 부착·점수·사람은 미상이다. 넓은 bbox 관측을 여러 이웃 타일로 분할하지 않았다.

도미니언 정정 화면의 두 공급 더미는 각각 보이는 윗장 한 관측이다. `같은 더미 · 관측 1개`와 `내부 순서·숨은 총수 미확정`을 함께 표시한다. DUCATO/PROVINCIA를 두 별개 더미로 유지하며 중앙·전경 TENUTA는 동명이라는 이유로 합치지 않는다. 전경 카드 역할/사람도 미상이다.

## 구현 경로와 과잉 확정 경계

`shared/restorationProfile.ts`의 역할 cue를 `server/hostedObservation.ts::prepareHostedObservation`가 선택 범위에 넣는다. 공개 촬영 영역과 owner_private를 구분하고 scene/v2 opt-in을 유지한다. 요청 area/field는 실제 역할의 증거가 아니다. `shared/sceneReading.ts::decodeSceneReading/validateStoredSceneReading`는 protocol/profile/source/literal ref를 검증하고 source transform을 한 번 적용한다. v2 이웃 축·방향 증거가 없으면 null로 남긴다.

`shared/roleStructure.ts::planRoleStructure/planTileNetwork`와 `shared/sceneDisplay.ts::resolveSceneDisplay`는 기존 native/canonical/manual body를 재사용한다. source 호환 실물의 semantic lane, explicit visible pile, frame 조건을 만족하는 칸, 증거 있는 이웃을 각각 다룬다. `server/restorationState.ts::applySceneCommands`의 subset 역할/구조 정정과 `src/RestorationSceneView.tsx`의 label은 해당 조건과 미정 부분을 구분한다. 제한된 검토에서 사진밖 실물·가린 총수·정확 사람·미상 판본을 새 관측 사실로 채운 반례는 발견하지 못했다.

루미큐브·사그라다·로스트시티·세븐원더스 원답 캡처는 기존 native/canonical/추정 표시가 보존되는 맥락 확인만 했다. 새 bounded 사례나 정확도 분모에 넣지 않는다. 사진 줄을 합법 meld로, 사그라다 18칸 표시를 새 판독 성공으로, 로스트시티 양측을 실제 사람으로, 구판 GIZAH(A)를 현행판으로 인증하지 않는다. 세븐원더스 대형 캡처는 축소 상태에서 모든 라벨을 읽은 검토도 아니다.

## 남은 유보와 검증 기록

아줄 실제 주소 수용/지속성, 카르카손 실제 이웃·feature 연결, 역할 후보의 독립 인간 확인, 판본과 private 정보는 이 자료로 확정할 수 없다. 실행 속도·모바일 사용성·실기기 성능·전체 판독 품질도 측정하지 않았다. 이 유보는 기준을 낮춰 성공 처리하지 않았으며 material 결함이나 새 선행 마일스톤으로 확대하지 않았다.

원본 view/photo와 동결 expert/bounded 자료의 SHA는 그대로다. 메모리 재투영 및 마지막 명령 undo에서 raw assertion digest가 변하지 않는다. 첫 자체 probe의 `frames.length===0` 가정은 legacy bbox frame을 무시한 오류여서 `수용 가능한 quad+localUp 없음`으로 바로잡았다. 수정한 probe와 선택 회귀가 통과했으며 이 probe 오류를 제품 실패로 집계하지 않았다.

현재 권한에 따라 산출물만 `expert-review/final/**`에 작성했다. 제품·원답·동결 기준·PROJECT_CONTEXT는 수정하지 않았다. material defect 목록은 비어 있으며, 위 유보를 해결했다고 주장하지 않는다.
'''
(out/'final-review.md').write_text(md)
# Final self-consistency: case refs/IDs are copied, never newly generated.
assert len(cases)==8 and len({c['caseId'] for c in cases})==8
assert sum(c['verdict']=='VERIFIED' for c in cases)==6
assert sum(c['verdict']=='UNCLEAR' for c in cases)==2
write('validation.json',{'status':'PASS-artifact-consistency','boundedCaseIds':[c['caseId'] for c in cases],'sourceEntriesMatched':len(source_recheck),'frozenEvidenceUnchanged':all(f['unchanged'] for f in frozen),'inputFilesMatched':len(inputs),'capturesPinned':len(screens),'caseCounts':report['counts'],'reports':{n:sha(out/n) for n in ['final-review.md','final-review.json','evidence-pin.json','bounded-replay.json','review.mts','focused-synthetic-tests.log','runtime-pin.json']}})
print(json.dumps({'status':'PASS-artifact-consistency','sourceEntries':len(source_recheck),'captures':len(screens),'cases':len(cases),'verdicts':report['counts']},ensure_ascii=False))
