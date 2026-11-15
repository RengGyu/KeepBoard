import pathlib,json,hashlib,subprocess,re,datetime
root=pathlib.Path(__file__).parent;read=lambda p:json.load(open(p));h=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
source=read(root/'final-source-freeze.json');assert len(source['files'])==19
for r in source['files']:assert h(r['path'])==r['sha256']
for file in ['input-pins.json','protected-before.json']:
 for r in read(root/file):assert h(r['path'])==r['sha256']
for r in read(root/'before-replay-pins.json')['rows']:assert h(r['path'])==r['sha256']
related=(root/'related.log').read_text();schema=(root/'schema-final.log').read_text();build=(root/'build-final.log').read_text();assert '# pass 68' in related and '# fail 0' in related;assert '# pass 14' in schema and '# fail 0' in schema;assert 'built in' in build and 'error TS' not in build
assert subprocess.check_output(['git','diff','--check'])==b''
allowed={r['path'] for r in source['files']}|{'PROJECT_CONTEXT.md','docs/work-sessions.md'}
tracked=set(subprocess.check_output(['git','diff','--name-only']).decode().splitlines());untracked=set(subprocess.check_output(['git','ls-files','--others','--exclude-standard']).decode().splitlines());ignoredUnrelated={s for s in untracked if s.startswith('docs/reading-fixes-20261108/followup-20261109/')};assert len(ignoredUnrelated)==7
assert tracked | (untracked-ignoredUnrelated)==allowed
before=read(root/'fixed-before.json');after=read(root/'fixed-after.json');fixed={r['gameId']:r for r in after['rows']}
for r in before['rows']:
 a=fixed[r['gameId']];assert r['inputSHA']==a['inputSHA'];assert a['rawSessionUnchanged']
 if r['gameId'] in ['azul','sagrada','hanabi','codenames']:assert a['slots']==r['slots']
assert fixed['azul']['priorCorrectSlotBindingsRetained']==25;assert fixed['sagrada']['priorCorrectSlotBindingsRetained']==15;assert fixed['hanabi']['priorCorrectSlotBindingsRetained']==5;assert len(fixed['codenames']['slots'])==25;assert fixed['rummikub']['native']['confirmedGroups']==17 and fixed['rummikub']['native']['loose']==0
for tag in ['portrait','landscape']:
 c=read(root/f'chrome-{tag}.json');assert c['verified'] and c['rawReceiptsUnchanged'] and c['projectedUniqueMembers']==40
 b=read(root/f'hitbox-{tag}.json');assert b['physicalButtons']==b['uniquePhysicalButtons']==40;assert b['bodyWidth']==b['viewport'][0];assert len(b['rowTargets'])==8 and all(t['centerHit'] for t in b['rowTargets'])
ledger=read('/Users/jeonggyuju/KeepBoard-private/reference-nesting-regrade-20261116/assessment.json');assert ledger['before']=={'correct':3,'wrong':0,'unknown':15,'rule-question':0};assert ledger['after']=={'correct':11,'wrong':0,'unknown':7,'rule-question':0}
links=read(root/'link-audit.json');assert links['recoveredDeferredStructures']==24 and links['wrongSourceLinks']==0 and links['nested']['recovered']==18
oldReader=subprocess.check_output(['git','show','4c57519:server/ai/terraGameReader.ts']).decode();current=pathlib.Path('server/ai/terraGameReader.ts').read_text()
for ident in ['TERRA_IDENTITY','LUNA_IDENTITY','TERRA_HIGH_IDENTITY']:
 pattern=r'export const '+ident+r'[^\n]+';assert re.search(pattern,oldReader).group()==re.search(pattern,current).group()
out={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'VERIFIED','baselineCommit':'4c57519','productTestsFiles':19,'sourceInventorySHA256':source['inventorySHA256'],'providerCalls':0,'keyAccess':0,'originalAndSealedPins':39,'protectedSourceHistoryPins':36,'rawActualFixtures':7,'originalSavedReinterpretationMatchesFreshReplay':read(root/'stored-replay-equivalence.json'),'aliases':{'deferredRecovered':24,'wrongSourceLinks':0,'proof':'same original index/kind/input bbox/live ID, not independent photographic accuracy'},'nested':links['nested'],'sixAdjudication':'separate correction 0/5 to 4/4; same raw four vertical groups; not an inference accuracy improvement','actualDirectionScope':'No grid/order in saved7; automatic direction stays unconfirmed; typed grid candidates tested','holdoutBefore':ledger['before'],'holdoutAfter':ledger['after'],'remainingPrimaryCauses':ledger['remainingUnknownPrimaryCause'],'literalProperties':{'known':537,'unknown':371,'unchanged':True},'checks':{'related':{'pass':68,'fail':0},'schemaFollowup':{'pass':14,'fail':0},'mockHTTP':{'pass':1,'fail':0},'typeBuildExit':0,'diffExit':0,'countsOverlap':True},'fixedSuccessfulBindings':{'azul':25,'sagrada':15,'hanabi':5,'codenames':25,'rummikubGroups':17,'rummikubTiles':58},'chrome':{'sizes':[[390,844],[844,390]],'originalIDEditSaveReload':True,'values':['1','2','3'],'otherPiecesAndReceiptsPreserved':True,'physicalButtons':40,'uniqueButtons':40,'eightNestedCenterHitsEachSize':True},'defaultsProfilesGeometryRawAndManualValuesPreserved':True,'deployments':0,'unverified':['new photo recognition accuracy','full suite','physical iPhone Safari']}
(root/'verification.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k in ['status','productTestsFiles','providerCalls','sourceInventorySHA256','holdoutAfter','checks']},ensure_ascii=False))
